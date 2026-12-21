import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  ACHIEVEMENTS,
  AI_LEVELS,
  AVATARS,
  DAILY_POOL,
  GAME_IDS,
  LESSON_INDEX,
  MAX_CPM,
  MULTIPLAYER_PASSAGES,
  NATURE_ENVS,
  SEASONS,
  STAGE_INDEX,
  STAGES,
  THEMES,
  lessonXp,
  levelForXp,
  levelInfo,
  sessionXp,
} from "./catalog.ts";
import { hashPassword, signToken, verifyPassword, verifyToken } from "./crypto.ts";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
};

const USERNAME_RE = /^[A-Za-z0-9_-]{3,24}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function getSupabase(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL");
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  let secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secretKey && secretKeysRaw) {
    try {
      secretKey = JSON.parse(secretKeysRaw).default;
    } catch {
      // ignore parse failure
    }
  }
  if (!url || !secretKey) {
    throw new HttpError(500, "Server database configuration is missing");
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function checkPasswordStrength(pw: string): string {
  if (typeof pw !== "string" || pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    throw new HttpError(422, "Password must be at least 8 characters with a letter and a number");
  }
  return pw;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayIso(baseIso = todayIso()): string {
  const d = new Date(`${baseIso}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function dailyText(dateStr: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(dateStr));
  const bytes = new Uint8Array(digest);
  const num = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  return DAILY_POOL[num % DAILY_POOL.length];
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    throw new HttpError(422, "Invalid JSON request body");
  }
}

async function requireUser(req: Request, sb: SupabaseClient) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) throw new HttpError(401, "Invalid or expired session");
  const uid = await verifyToken(token);
  if (!uid) throw new HttpError(401, "Invalid or expired session");
  const { data: user, error } = await sb.from("users").select("*").eq("id", uid).maybeSingle();
  if (error || !user) throw new HttpError(401, "Invalid or expired session");
  const { data: profile } = await sb.from("profiles").select("*").eq("user_id", uid).maybeSingle();
  if (!profile) {
    const { data: created, error: pErr } = await sb
      .from("profiles")
      .insert({ user_id: uid })
      .select("*")
      .single();
    if (pErr) throw new HttpError(500, "Could not load profile");
    return { user, profile: created };
  }
  return { user, profile };
}

function unlockedLessonIds(done: Set<string>): Set<string> {
  const openIds = new Set<string>();
  let prevComplete = true;
  for (const s of STAGES) {
    if (!prevComplete) break;
    let priorOk = true;
    for (const l of s.lessons) {
      if (priorOk) openIds.add(l.id);
      priorOk = priorOk && done.has(l.id);
    }
    prevComplete = s.lessons.every((l) => done.has(l.id));
  }
  return openIds;
}

function computeTotals(
  results: Array<{ wpm: number; accuracy: number; duration_sec: number }>,
  games: Array<{ wpm: number; accuracy: number; duration_sec: number; outcome: string }>,
) {
  const rCount = results.length;
  const gCount = games.length;
  const total = rCount + gCount;
  const rDur = results.reduce((s, x) => s + Number(x.duration_sec || 0), 0);
  const gDur = games.reduce((s, x) => s + Number(x.duration_sec || 0), 0);
  const sumWpm =
    results.reduce((s, x) => s + Number(x.wpm || 0), 0) +
    games.reduce((s, x) => s + Number(x.wpm || 0), 0);
  const sumAcc =
    results.reduce((s, x) => s + Number(x.accuracy || 0), 0) +
    games.reduce((s, x) => s + Number(x.accuracy || 0), 0);
  const bestWpm = Math.max(
    0,
    ...results.map((x) => Number(x.wpm || 0)),
    ...games.map((x) => Number(x.wpm || 0)),
  );
  const wins = games.filter((g) => g.outcome === "win").length;
  const currentWpm = results.length ? Number(results[0].wpm || 0) : 0;
  return {
    sessions: rCount,
    games_played: gCount,
    games_won: wins,
    practice_minutes: Number(((rDur + gDur) / 60).toFixed(1)),
    avg_wpm: Number((total ? sumWpm / total : 0).toFixed(1)),
    best_wpm: Number(bestWpm.toFixed(1)),
    avg_accuracy: Number((total ? sumAcc / total : 0).toFixed(1)),
    current_wpm: Number(currentWpm.toFixed(1)),
  };
}

async function mePayload(sb: SupabaseClient, user: Record<string, any>, profile: Record<string, any>) {
  const [{ data: lessonsRows }, { data: achRows }, { data: resultsRows }, { data: gameRows }] =
    await Promise.all([
      sb.from("lesson_progress").select("lesson_id").eq("user_id", user.id).eq("completed", true),
      sb.from("achievements").select("key, unlocked_at").eq("user_id", user.id),
      sb.from("typing_results").select("wpm, accuracy, duration_sec").eq("user_id", user.id).order("id", { ascending: false }),
      sb.from("game_records").select("wpm, accuracy, duration_sec, outcome").eq("user_id", user.id),
    ]);

  const lv = levelForXp(profile.xp);
  const today = todayIso();
  const done = (lessonsRows || []).map((r) => r.lesson_id);
  const ach = achRows || [];

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    is_verified: user.is_verified,
    created_at: user.created_at,
    avatar: profile.avatar,
    level: levelInfo(profile.xp),
    streak: profile.streak,
    best_streak: profile.best_streak,
    daily_claimed: profile.last_daily_claim === today,
    daily_challenge_done: profile.last_challenge_done === today,
    settings: {
      sound_on: profile.sound_on,
      animations: profile.animations,
      theme: profile.theme,
      keyboard_sound: profile.keyboard_sound,
      nature_env: profile.nature_env,
      nature_season: profile.nature_season,
    },
    stats: computeTotals(resultsRows || [], gameRows || []),
    completed_lessons: done,
    achievements: ach.map((a) => ({
      key: a.key,
      name: ACHIEVEMENTS[a.key]?.[0] ?? a.key,
      desc: ACHIEVEMENTS[a.key]?.[1] ?? "",
      unlocked_at: a.unlocked_at,
    })),
    all_achievements: Object.entries(ACHIEVEMENTS).map(([key, [name, desc]]) => ({
      key,
      name,
      desc,
    })),
    unlocked_avatars: Object.entries(AVATARS)
      .filter(([, need]) => lv >= need)
      .map(([k]) => k),
    avatar_requirements: AVATARS,
    unlocked_themes: Object.entries(THEMES)
      .filter(([, need]) => lv >= need)
      .map(([k]) => k),
    theme_requirements: THEMES,
  };
}

function nextStreak(profile: Record<string, any>, today = todayIso()) {
  if (profile.last_active === today) {
    return {
      streak: profile.streak,
      best_streak: profile.best_streak,
      last_active: profile.last_active,
    };
  }
  const streak = profile.last_active === yesterdayIso(today) ? (profile.streak || 0) + 1 : 1;
  return {
    streak,
    best_streak: Math.max(profile.best_streak || 0, streak),
    last_active: today,
  };
}

async function awardAndCheck(sb: SupabaseClient, userId: number, profile: Record<string, any>, xp: number) {
  const before = levelForXp(profile.xp);
  const newXp = (profile.xp || 0) + Math.max(0, xp);
  const streakPatch = nextStreak(profile);

  const { data: updatedProfile, error } = await sb
    .from("profiles")
    .update({ xp: newXp, ...streakPatch })
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) throw new HttpError(500, "Could not save progress");

  const after = levelForXp(updatedProfile.xp);

  const [{ data: rRows }, { data: gRows }, { data: lpRows }, { data: mpRows }, { data: existingAch }] =
    await Promise.all([
      sb.from("typing_results").select("wpm, accuracy, correct_chars, mode").eq("user_id", userId),
      sb.from("game_records").select("game_id, outcome, wpm").eq("user_id", userId),
      sb.from("lesson_progress").select("lesson_id").eq("user_id", userId).eq("completed", true),
      sb.from("match_results").select("id").eq("user_id", userId).eq("placement", 1).limit(1),
      sb.from("achievements").select("key").eq("user_id", userId),
    ]);

  const results = rRows || [];
  const games = gRows || [];
  const done = new Set((lpRows || []).map((r) => r.lesson_id));
  const owned = new Set((existingAch || []).map((a) => a.key));

  const bestWpm = Math.max(
    0,
    ...results.map((r) => Number(r.wpm || 0)),
    ...games.map((g) => Number(g.wpm || 0)),
  );
  const toGrant: string[] = [];
  const want = (key: string, cond: boolean) => {
    if (cond && !owned.has(key) && ACHIEVEMENTS[key]) {
      owned.add(key);
      toGrant.push(key);
    }
  };

  want("first_steps", results.length > 0);
  want("speed_30", bestWpm >= 30);
  want("speed_60", bestWpm >= 60);
  want("speed_90", bestWpm >= 90);
  want("perfect", results.some((r) => Number(r.accuracy) >= 100 && Number(r.correct_chars) >= 20));
  want("nature", results.some((r) => r.mode === "nature"));
  for (const s of STAGES) {
    if ([1, 4, 8].includes(s.id) && s.lessons.every((l) => done.has(l.id))) {
      want(`stage_${s.id}`, true);
    }
  }
  want("gamer", games.length > 0);
  want("winner_5", games.filter((g) => g.outcome === "win").length >= 5);
  want("all_games", new Set(games.map((g) => g.game_id)).size >= 10);
  want("streak_3", updatedProfile.streak >= 3);
  want("streak_7", updatedProfile.streak >= 7);
  want("level_5", after >= 5);
  want("level_10", after >= 10);
  want("mp_win", (mpRows || []).length > 0);

  if (toGrant.length > 0) {
    await sb
      .from("achievements")
      .upsert(toGrant.map((key) => ({ user_id: userId, key })), { onConflict: "user_id,key" });
  }

  return {
    xp_earned: xp,
    leveled_up: after > before,
    new_level: after,
    level: levelInfo(updatedProfile.xp),
    streak: updatedProfile.streak,
    new_achievements: toGrant.map((key) => ({
      key,
      name: ACHIEVEMENTS[key][0],
      desc: ACHIEVEMENTS[key][1],
    })),
  };
}

function metrics(correct: number, incorrect: number, secs: number) {
  const total = correct + incorrect;
  const acc = total ? (100 * correct) / total : 0;
  const cpm = correct / (secs / 60);
  return {
    wpm: Number((cpm / 5).toFixed(1)),
    cpm: Number(cpm.toFixed(1)),
    accuracy: Number(acc.toFixed(1)),
  };
}

function makeRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const buf = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(buf, (b) => chars[b % chars.length]).join("");
}

function pickPassage(): string {
  const buf = crypto.getRandomValues(new Uint32Array(1));
  return MULTIPLAYER_PASSAGES[buf[0] % MULTIPLAYER_PASSAGES.length];
}

async function handleRequest(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  const url = new URL(req.url);
  const path =
    url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/api(?=\/|$)/, "") || "/";
  const method = req.method.toUpperCase();

  if (method === "GET" && path === "/health") {
    return json({ status: "ok" });
  }

  const sb = getSupabase();

  // ── Auth ──
  if (method === "POST" && path === "/auth/register") {
    const body = await readJson(req);
    const username = String(body.username ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const confirm = String(body.confirm_password ?? "");

    if (!USERNAME_RE.test(username)) {
      throw new HttpError(422, "Username: 3\u201324 letters, numbers, _ or -");
    }
    if (!EMAIL_RE.test(email) || email.length > 254) {
      throw new HttpError(422, "Please enter a valid email address");
    }
    checkPasswordStrength(password);
    if (password !== confirm) {
      throw new HttpError(422, "Passwords do not match");
    }

    const [{ data: byEmail }, { data: byUser }] = await Promise.all([
      sb.from("users").select("id").ilike("email", email).limit(1),
      sb.from("users").select("id").ilike("username", username).limit(1),
    ]);
    if (byEmail && byEmail.length > 0) {
      throw new HttpError(409, "That email is already registered");
    }
    if (byUser && byUser.length > 0) {
      throw new HttpError(409, "That username is taken");
    }

    const passwordHash = await hashPassword(password);
    const { data: user, error: uErr } = await sb
      .from("users")
      .insert({
        username,
        email,
        password_hash: passwordHash,
        is_verified: true,
        verify_token: null,
      })
      .select("id")
      .single();

    if (uErr || !user) {
      if (uErr?.code === "23505") {
        throw new HttpError(409, "That email or username is already registered");
      }
      throw new HttpError(500, "Could not create account");
    }

    const { error: pErr } = await sb.from("profiles").insert({ user_id: user.id });
    if (pErr) {
      await sb.from("users").delete().eq("id", user.id);
      throw new HttpError(500, "Could not initialize user profile");
    }

    return json(
      {
        message: "Account created! You can log in now.",
        verification_required: false,
        email_sent: false,
        auto_verified: true,
      },
      201,
    );
  }

  if (method === "POST" && path === "/auth/verify") {
    const token = url.searchParams.get("token") || "";
    if (!token) throw new HttpError(400, "Invalid or already-used verification link");
    const { data: user } = await sb
      .from("users")
      .select("id")
      .eq("verify_token", token)
      .maybeSingle();
    if (!user) throw new HttpError(400, "Invalid or already-used verification link");
    await sb.from("users").update({ is_verified: true, verify_token: null }).eq("id", user.id);
    return json({ message: "Email verified. You can log in now." });
  }

  if (method === "POST" && path === "/auth/login") {
    const body = await readJson(req);
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const remember = Boolean(body.remember);

    const { data: user } = await sb.from("users").select("*").ilike("email", email).maybeSingle();
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      throw new HttpError(401, "Incorrect email or password");
    }
    return json({
      access_token: await signToken(user.id, remember),
      token_type: "bearer",
    });
  }

  if (method === "POST" && path === "/auth/resend-verification") {
    return json({ message: "If that account exists and is unverified, a new link was sent." });
  }

  if (method === "POST" && path === "/auth/forgot") {
    return json({
      message: "Email delivery is not configured on this deployment. Please contact support to reset your password.",
    });
  }

  if (method === "POST" && path === "/auth/reset") {
    const body = await readJson(req);
    const token = String(body.token ?? "");
    const password = checkPasswordStrength(String(body.password ?? ""));
    if (!token) throw new HttpError(400, "Reset link is invalid or has expired");
    const { data: user } = await sb
      .from("users")
      .select("id, reset_expires")
      .eq("reset_token", token)
      .maybeSingle();
    if (!user || !user.reset_expires || new Date(user.reset_expires).getTime() < Date.now()) {
      throw new HttpError(400, "Reset link is invalid or has expired");
    }
    await sb
      .from("users")
      .update({
        password_hash: await hashPassword(password),
        reset_token: null,
        reset_expires: null,
      })
      .eq("id", user.id);
    return json({ message: "Password updated. Please log in." });
  }

  // ── Authenticated routes ──
  const { user, profile } = await requireUser(req, sb);

  if (method === "GET" && path === "/me") {
    return json(await mePayload(sb, user, profile));
  }

  if (method === "PATCH" && path === "/me/settings") {
    const body = await readJson(req);
    const lv = levelForXp(profile.xp);
    const patch: Record<string, unknown> = {};

    if (body.sound_on !== undefined && body.sound_on !== null) patch.sound_on = Boolean(body.sound_on);
    if (body.keyboard_sound !== undefined && body.keyboard_sound !== null) {
      patch.keyboard_sound = Boolean(body.keyboard_sound);
    }
    if (body.animations !== undefined && body.animations !== null) {
      const a = String(body.animations);
      if (!["full", "reduced", "off"].includes(a)) throw new HttpError(422, "Invalid animation setting");
      patch.animations = a;
    }
    if (body.avatar !== undefined && body.avatar !== null) {
      const av = String(body.avatar);
      if (!(av in AVATARS) || AVATARS[av] > lv) throw new HttpError(403, "That avatar is still locked");
      patch.avatar = av;
    }
    if (body.theme !== undefined && body.theme !== null) {
      const th = String(body.theme);
      if (!(th in THEMES) || THEMES[th] > lv) throw new HttpError(403, "That theme is still locked");
      patch.theme = th;
    }
    if (body.nature_env !== undefined && body.nature_env !== null) {
      const env = String(body.nature_env);
      if (!NATURE_ENVS.includes(env)) throw new HttpError(422, "Unknown environment");
      patch.nature_env = env;
    }
    if (body.nature_season !== undefined && body.nature_season !== null) {
      const season = String(body.nature_season);
      if (!SEASONS.includes(season)) throw new HttpError(422, "Unknown season");
      patch.nature_season = season;
    }

    let nextProfile = profile;
    if (Object.keys(patch).length > 0) {
      const { data: updated, error } = await sb
        .from("profiles")
        .update(patch)
        .eq("user_id", user.id)
        .select("*")
        .single();
      if (error || !updated) throw new HttpError(500, "Could not save settings");
      nextProfile = updated;
    }
    return json(await mePayload(sb, user, nextProfile));
  }

  if (method === "POST" && path === "/me/username") {
    const body = await readJson(req);
    const username = String(body.username ?? "").trim();
    if (!USERNAME_RE.test(username)) {
      throw new HttpError(422, "Username: 3\u201324 letters, numbers, _ or -");
    }
    const { data: clash } = await sb
      .from("users")
      .select("id")
      .ilike("username", username)
      .neq("id", user.id)
      .limit(1);
    if (clash && clash.length > 0) throw new HttpError(409, "That username is taken");
    const { data: updatedUser, error } = await sb
      .from("users")
      .update({ username })
      .eq("id", user.id)
      .select("*")
      .single();
    if (error || !updatedUser) throw new HttpError(500, "Could not update username");
    return json(await mePayload(sb, updatedUser, profile));
  }

  if (method === "POST" && path === "/me/password") {
    const body = await readJson(req);
    const currentPw = String(body.current_password ?? "");
    const newPw = checkPasswordStrength(String(body.new_password ?? ""));
    if (!(await verifyPassword(currentPw, user.password_hash))) {
      throw new HttpError(403, "Current password is incorrect");
    }
    await sb.from("users").update({ password_hash: await hashPassword(newPw) }).eq("id", user.id);
    return json({ message: "Password changed" });
  }

  if (method === "GET" && path === "/lessons") {
    const { data: rows } = await sb.from("lesson_progress").select("*").eq("user_id", user.id);
    const pm = new Map((rows || []).map((r) => [r.lesson_id, r]));
    const done = new Set((rows || []).filter((r) => r.completed).map((r) => r.lesson_id));
    const openIds = unlockedLessonIds(done);

    const stages = STAGES.map((s) => {
      const lessons = s.lessons.map((l) => {
        const pr = pm.get(l.id);
        return {
          ...l,
          unlocked: openIds.has(l.id),
          completed: done.has(l.id),
          best_accuracy: pr ? Number(Number(pr.best_accuracy || 0).toFixed(1)) : 0,
          best_wpm: pr ? Number(Number(pr.best_wpm || 0).toFixed(1)) : 0,
          attempts: pr ? pr.attempts || 0 : 0,
          xp: lessonXp(l.id),
        };
      });
      const nDone = lessons.filter((l) => l.completed).length;
      return {
        id: s.id,
        name: s.name,
        explain: s.explain,
        required_accuracy: s.required_accuracy,
        xp_reward: s.xp_reward,
        completed: nDone === lessons.length,
        completed_count: nDone,
        unlocked: lessons[0].unlocked,
        lessons,
      };
    });
    return json({ stages });
  }

  if (method === "GET" && path === "/daily") {
    const d = todayIso();
    return json({
      date: d,
      text: await dailyText(d),
      target_accuracy: 95,
      bonus_xp: 60,
      completed: profile.last_challenge_done === d,
    });
  }

  if (method === "POST" && path === "/results") {
    const body = await readJson(req);
    const mode = String(body.mode ?? "");
    const ref = body.ref !== undefined && body.ref !== null ? String(body.ref).slice(0, 32) : null;
    const correct = Number(body.correct_chars ?? -1);
    const incorrect = Number(body.incorrect_chars ?? -1);
    const durationSec = Number(body.duration_sec ?? 0);
    const consistency = Math.max(0, Math.min(100, Number(body.consistency ?? 0)));

    if (!["lesson", "practice", "nature", "daily"].includes(mode)) {
      throw new HttpError(422, "Invalid typing mode");
    }
    if (!Number.isInteger(correct) || correct < 0 || correct > 20000) {
      throw new HttpError(422, "Invalid correct_chars");
    }
    if (!Number.isInteger(incorrect) || incorrect < 0 || incorrect > 20000) {
      throw new HttpError(422, "Invalid incorrect_chars");
    }
    if (!Number.isFinite(durationSec) || durationSec <= 0 || durationSec > 3600) {
      throw new HttpError(422, "Invalid duration_sec");
    }

    const m = metrics(correct, incorrect, durationSec);
    if (m.cpm > MAX_CPM) {
      throw new HttpError(422, "Result rejected: typing speed is not plausible");
    }

    const extra: Record<string, unknown> = {};
    let base = 0;
    let lessonDone = false;

    if (mode === "lesson") {
      const lesson = ref ? LESSON_INDEX[ref] : undefined;
      if (!lesson) throw new HttpError(422, "Unknown lesson");
      const { data: lpRows } = await sb.from("lesson_progress").select("*").eq("user_id", user.id);
      const pm = new Map((lpRows || []).map((r) => [r.lesson_id, r]));
      const done = new Set((lpRows || []).filter((r) => r.completed).map((r) => r.lesson_id));
      if (!unlockedLessonIds(done).has(ref!)) {
        throw new HttpError(403, "Lesson is locked \u2014 finish the previous lesson first");
      }
      const stage = STAGE_INDEX[lesson.stage];
      const finished = correct >= lesson.text.length * 0.95;
      const existing = pm.get(ref!);
      const passed = finished && m.accuracy >= stage.required_accuracy;
      const wasCompleted = Boolean(existing?.completed);
      if (passed && !wasCompleted) {
        lessonDone = true;
        base = lessonXp(ref!);
        if (stage.lessons.every((l) => l.id === ref || done.has(l.id))) {
          base += stage.xp_reward;
          extra.stage_completed = stage.id;
        }
      }

      const lpPatch = {
        user_id: user.id,
        stage: stage.id,
        lesson_id: ref!,
        attempts: (existing?.attempts || 0) + 1,
        best_accuracy: Math.max(Number(existing?.best_accuracy || 0), m.accuracy),
        best_wpm: Math.max(Number(existing?.best_wpm || 0), m.wpm),
        completed: wasCompleted || passed,
        completed_at: existing?.completed_at ?? (passed ? new Date().toISOString() : null),
      };
      await sb.from("lesson_progress").upsert(lpPatch, { onConflict: "user_id,lesson_id" });
      extra.passed = passed;
      extra.required_accuracy = stage.required_accuracy;
      extra.lesson_completed = lessonDone;
    } else if (mode === "daily") {
      const d = todayIso();
      if (ref !== d) throw new HttpError(422, "Daily challenge is for today only");
      const text = await dailyText(d);
      if (profile.last_challenge_done !== d && m.accuracy >= 95 && correct >= text.length * 0.95) {
        base = 60;
        extra.daily_bonus = 60;
        await sb.from("profiles").update({ last_challenge_done: d }).eq("user_id", user.id);
        profile.last_challenge_done = d;
      }
    }

    let xp = sessionXp(m.wpm, m.accuracy, correct, base);
    if (mode === "lesson" && !lessonDone) {
      xp = Math.min(xp, 15);
    }

    await sb.from("typing_results").insert({
      user_id: user.id,
      mode,
      ref,
      wpm: m.wpm,
      cpm: m.cpm,
      accuracy: m.accuracy,
      correct_chars: correct,
      incorrect_chars: incorrect,
      duration_sec: durationSec,
      consistency,
      xp_earned: xp,
    });

    const reward = await awardAndCheck(sb, user.id, profile, xp);
    return json({ result: m, ...extra, ...reward });
  }

  if (method === "POST" && path === "/games/records") {
    const body = await readJson(req);
    const gameId = String(body.game_id ?? "");
    const outcome = String(body.outcome ?? "");
    const score = Number(body.score ?? -1);
    const correct = Number(body.correct_chars ?? -1);
    const incorrect = Number(body.incorrect_chars ?? -1);
    const durationSec = Number(body.duration_sec ?? 0);
    const opponent = body.opponent ? String(body.opponent) : null;

    if (!GAME_IDS.includes(gameId)) throw new HttpError(422, "Unknown game");
    if (!["win", "lose"].includes(outcome)) throw new HttpError(422, "Invalid outcome");
    if (opponent && !(opponent in AI_LEVELS)) throw new HttpError(422, "Unknown opponent level");
    if (!Number.isInteger(score) || score < 0 || score > 10_000_000) throw new HttpError(422, "Invalid score");
    if (!Number.isInteger(correct) || correct < 0 || correct > 20000) throw new HttpError(422, "Invalid correct_chars");
    if (!Number.isInteger(incorrect) || incorrect < 0 || incorrect > 20000) throw new HttpError(422, "Invalid incorrect_chars");
    if (!Number.isFinite(durationSec) || durationSec <= 0 || durationSec > 3600) throw new HttpError(422, "Invalid duration_sec");

    const m = metrics(correct, incorrect, durationSec);
    if (m.cpm > MAX_CPM) {
      throw new HttpError(422, "Result rejected: typing speed is not plausible");
    }

    const mult = AI_LEVELS[opponent || "intermediate"] ?? 1.0;
    const base = (outcome === "win" ? 20 : 5) * mult;
    const xp = sessionXp(m.wpm, m.accuracy, correct, Math.trunc(base));

    await sb.from("game_records").insert({
      user_id: user.id,
      game_id: gameId,
      outcome,
      score,
      wpm: m.wpm,
      accuracy: m.accuracy,
      duration_sec: durationSec,
      opponent,
      xp_earned: xp,
    });

    const reward = await awardAndCheck(sb, user.id, profile, xp);
    return json({ result: m, ...reward });
  }

  if (method === "POST" && path === "/rewards/daily") {
    const today = todayIso();
    if (profile.last_daily_claim === today) {
      throw new HttpError(409, "Daily reward already claimed");
    }
    const streakPatch = nextStreak(profile, today);
    const { data: updated } = await sb
      .from("profiles")
      .update({ last_daily_claim: today, ...streakPatch })
      .eq("user_id", user.id)
      .select("*")
      .single();
    const xp = 25 + Math.min(streakPatch.streak, 10) * 5;
    const reward = await awardAndCheck(sb, user.id, updated || profile, xp);
    return json(reward);
  }

  if (method === "GET" && path === "/stats") {
    const range = url.searchParams.get("range") || "weekly";
    if (!["daily", "weekly", "monthly", "all"].includes(range)) {
      throw new HttpError(422, "range must be daily, weekly, monthly or all");
    }
    const daysMap: Record<string, number> = { daily: 1, weekly: 7, monthly: 30 };
    const sinceIso =
      range === "all"
        ? "2000-01-01T00:00:00.000Z"
        : new Date(Date.now() - daysMap[range] * 86400_000).toISOString();

    const [{ data: allResults }, { data: allGames }, { data: lpRows }] = await Promise.all([
      sb
        .from("typing_results")
        .select("mode, wpm, accuracy, correct_chars, duration_sec, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      sb
        .from("game_records")
        .select("game_id, outcome, score, wpm, accuracy, duration_sec, created_at")
        .eq("user_id", user.id),
      sb.from("lesson_progress").select("lesson_id").eq("user_id", user.id).eq("completed", true),
    ]);

    const rList = allResults || [];
    const gList = allGames || [];
    const sinceMs = new Date(sinceIso).getTime();

    const rows = [
      ...rList
        .filter((r) => new Date(r.created_at).getTime() >= sinceMs)
        .map((r) => ({
          at: new Date(r.created_at),
          wpm: Number(r.wpm),
          acc: Number(r.accuracy),
          dur: Number(r.duration_sec),
        })),
      ...gList
        .filter((g) => new Date(g.created_at).getTime() >= sinceMs)
        .map((g) => ({
          at: new Date(g.created_at),
          wpm: Number(g.wpm),
          acc: Number(g.accuracy),
          dur: Number(g.duration_sec),
        })),
    ].sort((a, b) => a.at.getTime() - b.at.getTime());

    const spanDays =
      rows.length >= 2 ? (rows[rows.length - 1].at.getTime() - rows[0].at.getTime()) / 86400_000 : 0;

    const buckets = new Map<string, Array<{ wpm: number; acc: number; dur: number }>>();
    for (const row of rows) {
      let key: string;
      if (range === "daily") {
        key = `${String(row.at.getUTCHours()).padStart(2, "0")}:00`;
      } else if (range === "all" && spanDays > 60) {
        const d = new Date(Date.UTC(row.at.getUTCFullYear(), row.at.getUTCMonth(), row.at.getUTCDate()));
        const day = (d.getUTCDay() + 6) % 7;
        d.setUTCDate(d.getUTCDate() - day);
        key = d.toISOString().slice(0, 10);
      } else {
        key = row.at.toISOString().slice(0, 10);
      }
      const arr = buckets.get(key) || [];
      arr.push({ wpm: row.wpm, acc: row.acc, dur: row.dur });
      buckets.set(key, arr);
    }

    const series = Array.from(buckets.entries()).map(([label, v]) => ({
      label,
      avg_wpm: Number((v.reduce((s, x) => s + x.wpm, 0) / v.length).toFixed(1)),
      best_wpm: Number(Math.max(...v.map((x) => x.wpm)).toFixed(1)),
      avg_accuracy: Number((v.reduce((s, x) => s + x.acc, 0) / v.length).toFixed(1)),
      minutes: Number((v.reduce((s, x) => s + x.dur, 0) / 60).toFixed(1)),
      sessions: v.length,
    }));

    const gameMap = new Map<
      string,
      { plays: number; wins: number; bestScore: number; sumWpm: number; sumAcc: number }
    >();
    for (const g of gList) {
      const cur = gameMap.get(g.game_id) || {
        plays: 0,
        wins: 0,
        bestScore: 0,
        sumWpm: 0,
        sumAcc: 0,
      };
      cur.plays += 1;
      if (g.outcome === "win") cur.wins += 1;
      cur.bestScore = Math.max(cur.bestScore, Number(g.score || 0));
      cur.sumWpm += Number(g.wpm || 0);
      cur.sumAcc += Number(g.accuracy || 0);
      gameMap.set(g.game_id, cur);
    }
    const games = Array.from(gameMap.entries()).map(([game_id, g]) => ({
      game_id,
      plays: g.plays,
      wins: g.wins,
      best_score: g.bestScore,
      avg_wpm: Number((g.sumWpm / g.plays).toFixed(1)),
      avg_accuracy: Number((g.sumAcc / g.plays).toFixed(1)),
    }));

    const done = new Set((lpRows || []).map((r) => r.lesson_id));
    const lessonProgress = STAGES.map((s) => ({
      stage: s.id,
      name: s.name,
      total: s.lessons.length,
      completed: s.lessons.filter((l) => done.has(l.id)).length,
    }));

    const bestWpm = rList.length ? Math.max(...rList.map((r) => Number(r.wpm || 0))) : 0;
    const accRows = rList.filter((r) => Number(r.correct_chars) >= 20);
    const bestAcc = accRows.length ? Math.max(...accRows.map((r) => Number(r.accuracy || 0))) : 0;
    const longest = rList.length ? Math.max(...rList.map((r) => Number(r.duration_sec || 0))) : 0;

    return json({
      range,
      series,
      totals: computeTotals(rList, gList),
      records: {
        best_wpm: Number(bestWpm.toFixed(1)),
        best_accuracy: Number(bestAcc.toFixed(1)),
        longest_session_sec: Math.round(longest),
        best_streak: profile.best_streak,
      },
      games,
      lesson_progress: lessonProgress,
      recent: rList.slice(0, 8).map((r) => ({
        mode: r.mode,
        wpm: r.wpm,
        accuracy: r.accuracy,
        at: r.created_at,
      })),
    });
  }

  // ── Multiplayer REST endpoints ──
  if (method === "GET" && path === "/matches") {
    const { data: rows } = await sb
      .from("match_results")
      .select("placement, wpm, accuracy, xp_earned, created_at")
      .eq("user_id", user.id)
      .order("id", { ascending: false })
      .limit(10);
    return json(
      (rows || []).map((m) => ({
        placement: m.placement,
        wpm: m.wpm,
        accuracy: m.accuracy,
        xp: m.xp_earned,
        at: m.created_at,
      })),
    );
  }

  if (method === "GET" && path === "/rooms/public/open") {
    const recentSince = new Date(Date.now() - 30 * 60_000).toISOString();
    const { data: rows } = await sb
      .from("rooms")
      .select("code, mode, game_id, difficulty")
      .eq("is_public", true)
      .eq("status", "waiting")
      .gte("created_at", recentSince)
      .order("id", { ascending: false })
      .limit(20);
    return json(
      (rows || []).map((r) => ({
        code: r.code,
        players: 1,
        max_players: 4,
        mode: r.mode || "typing",
        game_id: r.game_id || null,
        difficulty: r.difficulty || "intermediate",
      })),
    );
  }

  if (method === "POST" && path === "/rooms") {
    const body = await readJson(req);
    const isPublic = Boolean(body.public);
    const mode = body.mode === "game" ? "game" : body.mode === "duel" ? "duel" : "typing";
    const gameId = mode === "game" ? String(body.game_id ?? "") : null;
    const difficulty = String(body.difficulty ?? "intermediate");
    if (mode === "game" && !GAME_IDS.includes(gameId!)) {
      throw new HttpError(422, "Please select a valid game");
    }
    if (!(difficulty in AI_LEVELS)) {
      throw new HttpError(422, "Invalid difficulty level");
    }
    const code = makeRoomCode();
    const text = pickPassage();
    const { error } = await sb
      .from("rooms")
      .insert({ code, host_id: user.id, is_public: isPublic, status: "waiting", text, mode, game_id: gameId, difficulty });
    if (error) throw new HttpError(500, "Could not create room");
    return json(
      { code, host_id: user.id, text, public: isPublic, mode, game_id: gameId, difficulty, status: "waiting", max_players: 4, min_players: 2 },
      201,
    );
  }

  if (method === "POST" && path === "/rooms/quick") {
    let body: Record<string, unknown> = {};
    try {
      const raw = await req.text();
      if (raw) body = JSON.parse(raw);
    } catch {
      body = {};
    }
    const mode = body.mode === "game" ? "game" : body.mode === "duel" ? "duel" : "typing";
    const gameId = mode === "game" ? String(body.game_id ?? "") : null;
    const difficulty = String(body.difficulty ?? "intermediate");
    if (mode === "game" && !GAME_IDS.includes(gameId!)) {
      throw new HttpError(422, "Please select a valid game");
    }
    if (!(difficulty in AI_LEVELS)) {
      throw new HttpError(422, "Invalid difficulty level");
    }
    const recentSince = new Date(Date.now() - 30 * 60_000).toISOString();
    let q = sb
      .from("rooms")
      .select("code")
      .eq("is_public", true)
      .eq("status", "waiting")
      .eq("mode", mode)
      .gte("created_at", recentSince)
      .order("id", { ascending: false })
      .limit(1);
    if (mode === "game") q = q.eq("game_id", gameId);
    const { data: open } = await q.maybeSingle();
    if (open) return json({ code: open.code, created: false });
    const code = makeRoomCode();
    const text = pickPassage();
    const { error } = await sb
      .from("rooms")
      .insert({ code, host_id: user.id, is_public: true, status: "waiting", text, mode, game_id: gameId, difficulty });
    if (error) throw new HttpError(500, "Could not create room");
    return json({ code, created: true });
  }

  if (method === "POST" && path.startsWith("/rooms/") && path.endsWith("/status")) {
    const code = path.slice("/rooms/".length, -"/status".length).toUpperCase();
    const body = await readJson(req);
    const status = String(body.status ?? "");
    if (!["waiting", "playing", "done", "closed"].includes(status)) {
      throw new HttpError(422, "Invalid room status");
    }
    const { data: room } = await sb.from("rooms").select("*").eq("code", code).maybeSingle();
    if (!room) throw new HttpError(404, "Room not found");
    const patch: Record<string, unknown> = { status };
    if (body.rematch) {
      if (room.host_id !== user.id) throw new HttpError(403, "Only host can start rematch");
      patch.text = pickPassage();
    }
    const { data: updated, error } = await sb
      .from("rooms")
      .update(patch)
      .eq("id", room.id)
      .select("code, status, text, host_id, is_public, mode, game_id, difficulty")
      .single();
    if (error || !updated) throw new HttpError(500, "Could not update room");
    return json(updated);
  }

  if (method === "POST" && path.startsWith("/rooms/") && path.endsWith("/finish")) {
    const code = path.slice("/rooms/".length, -"/finish".length).toUpperCase();
    const body = await readJson(req);
    const { data: room } = await sb.from("rooms").select("*").eq("code", code).maybeSingle();
    if (!room) throw new HttpError(404, "Room not found");

    const correct = Number(body.correct_chars ?? -1);
    const incorrect = Number(body.incorrect_chars ?? -1);
    const durationSec = Number(body.duration_sec ?? 0);
    const placement = Number(body.placement ?? 1);
    const totalPlayers = Number(body.total_players ?? 1);
    const finished = Boolean(body.finished);

    if (!Number.isInteger(correct) || correct < 0 || correct > 20000) throw new HttpError(422, "Invalid correct_chars");
    if (!Number.isInteger(incorrect) || incorrect < 0 || incorrect > 20000) throw new HttpError(422, "Invalid incorrect_chars");
    if (!Number.isFinite(durationSec) || durationSec <= 0 || durationSec > 3600) throw new HttpError(422, "Invalid duration_sec");
    if (!Number.isInteger(placement) || placement < 1 || placement > 8) throw new HttpError(422, "Invalid placement");

    const m = metrics(correct, incorrect, durationSec);
    if (m.cpm > MAX_CPM) throw new HttpError(422, "Result rejected: typing speed is not plausible");

    let xp = 0;
    if (correct >= 20 && totalPlayers >= 2) {
      const placeBonus: Record<number, number> = { 1: 40, 2: 25, 3: 15 };
      const base = finished ? (placeBonus[placement] ?? 8) : 5;
      xp = sessionXp(m.wpm, m.accuracy, correct, base);
    }

    await Promise.all([
      sb.from("match_results").insert({
        room_id: room.id,
        user_id: user.id,
        placement,
        wpm: m.wpm,
        accuracy: m.accuracy,
        xp_earned: xp,
      }),
      sb.from("typing_results").insert({
        user_id: user.id,
        mode: "practice",
        ref: "multiplayer",
        wpm: m.wpm,
        cpm: m.cpm,
        accuracy: m.accuracy,
        correct_chars: correct,
        incorrect_chars: incorrect,
        duration_sec: durationSec,
        consistency: 0,
        xp_earned: xp,
      }),
    ]);

    const award = await awardAndCheck(sb, user.id, profile, xp);
    return json({ wpm: m.wpm, accuracy: m.accuracy, xp, award });
  }

  if (method === "GET" && path.startsWith("/rooms/")) {
    const code = path.slice("/rooms/".length).toUpperCase();
    const { data: room } = await sb.from("rooms").select("*").eq("code", code).maybeSingle();
    if (!room || room.status === "closed") {
      throw new HttpError(404, "Room not found or already closed");
    }
    return json({
      code: room.code,
      status: room.status,
      players: 1,
      max_players: 4,
      min_players: 2,
      public: room.is_public,
      host_id: room.host_id,
      text: room.text || pickPassage(),
      mode: room.mode || "typing",
      game_id: room.game_id || null,
      difficulty: room.difficulty || "intermediate",
    });
  }

  throw new HttpError(404, "Not found");
}

Deno.serve(async (req: Request) => {
  try {
    return await handleRequest(req);
  } catch (err) {
    if (err instanceof HttpError) {
      return json({ detail: err.message }, err.status);
    }
    console.error("Unhandled Edge Function error:", err);
    return json({ detail: "Internal server error" }, 500);
  }
});
