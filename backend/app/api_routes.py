from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
import hashlib, random
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func
from sqlalchemy.orm import Session
from .database import get_db
from . import models, progression as prog
from .lessons import STAGES, LESSON_INDEX, STAGE_INDEX, lesson_xp
from .security import current_user, hash_password, verify_password
from .auth_routes import check_password_strength, USERNAME_RE

router = APIRouter(prefix="/api", tags=["api"])

GAME_IDS = ["battle", "dragon", "racing", "ninja", "zombie", "space", "sword", "parkour",
            "monster", "tower", "basketball", "hacker", "samurai", "runner", "boss"]
AI_LEVELS = {"beginner": 0.8, "intermediate": 1.0, "advanced": 1.25}
NATURE_ENVS = ["forest", "waterfall", "beach", "rain", "winter", "cherry", "autumn"]
SEASONS = ["auto", "spring", "summer", "rainy", "autumn", "winter"]
MAX_CPM = 1500  # >300 WPM sustained is not plausible for human typing


# ───────────────────────── profile ─────────────────────────
def _totals(db: Session, uid: int) -> dict:
    R, G = models.TypingResult, models.GameRecord
    r = db.query(func.count(R.id), func.coalesce(func.sum(R.duration_sec), 0),
                 func.coalesce(func.avg(R.wpm), 0), func.coalesce(func.max(R.wpm), 0),
                 func.coalesce(func.avg(R.accuracy), 0)).filter(R.user_id == uid).one()
    g = db.query(func.count(G.id), func.coalesce(func.sum(G.duration_sec), 0),
                 func.coalesce(func.avg(G.wpm), 0), func.coalesce(func.max(G.wpm), 0),
                 func.coalesce(func.avg(G.accuracy), 0),
                 func.coalesce(func.sum(G.outcome == "win"), 0)).filter(G.user_id == uid).one()
    n = r[0] + g[0]
    avg_wpm = (r[2] * r[0] + g[2] * g[0]) / n if n else 0
    avg_acc = (r[4] * r[0] + g[4] * g[0]) / n if n else 0
    last = db.query(R.wpm).filter(R.user_id == uid).order_by(R.id.desc()).first()
    return {"sessions": r[0], "games_played": g[0], "games_won": int(g[5]),
            "practice_minutes": round((r[1] + g[1]) / 60, 1),
            "avg_wpm": round(avg_wpm, 1), "best_wpm": round(max(r[3], g[3]), 1),
            "avg_accuracy": round(avg_acc, 1),
            "current_wpm": round(last[0], 1) if last else 0}


def me_payload(db: Session, user: models.User) -> dict:
    p = user.profile
    lv = prog.level_for_xp(p.xp)
    done = [r.lesson_id for r in db.query(models.LessonProgress)
            .filter_by(user_id=user.id, completed=True)]
    ach = db.query(models.Achievement).filter_by(user_id=user.id).all()
    return {
        "id": user.id, "username": user.username, "email": user.email,
        "is_verified": user.is_verified, "created_at": user.created_at.isoformat(),
        "avatar": p.avatar, "level": prog.level_info(p.xp),
        "streak": p.streak, "best_streak": p.best_streak,
        "daily_claimed": p.last_daily_claim == date.today(),
        "daily_challenge_done": p.last_challenge_done == date.today(),
        "settings": {"sound_on": p.sound_on, "animations": p.animations, "theme": p.theme,
                     "keyboard_sound": p.keyboard_sound, "nature_env": p.nature_env,
                     "nature_season": p.nature_season},
        "stats": _totals(db, user.id),
        "completed_lessons": done,
        "achievements": [{"key": a.key, "name": prog.ACHIEVEMENTS[a.key][0],
                          "desc": prog.ACHIEVEMENTS[a.key][1],
                          "unlocked_at": a.unlocked_at.isoformat()} for a in ach],
        "all_achievements": [{"key": k, "name": v[0], "desc": v[1]} for k, v in prog.ACHIEVEMENTS.items()],
        "unlocked_avatars": [k for k, need in prog.AVATARS.items() if lv >= need],
        "avatar_requirements": prog.AVATARS,
        "unlocked_themes": [k for k, need in prog.THEMES.items() if lv >= need],
        "theme_requirements": prog.THEMES,
    }


@router.get("/me")
def get_me(user: models.User = Depends(current_user), db: Session = Depends(get_db)):
    return me_payload(db, user)


class SettingsIn(BaseModel):
    sound_on: bool | None = None
    animations: str | None = Field(None, pattern="^(full|reduced|off)$")
    theme: str | None = None
    keyboard_sound: bool | None = None
    avatar: str | None = None
    nature_env: str | None = None
    nature_season: str | None = None


@router.patch("/me/settings")
def update_settings(data: SettingsIn, user: models.User = Depends(current_user),
                    db: Session = Depends(get_db)):
    p, lv = user.profile, prog.level_for_xp(user.profile.xp)
    d = data.model_dump(exclude_none=True)
    if "avatar" in d and (d["avatar"] not in prog.AVATARS or prog.AVATARS[d["avatar"]] > lv):
        raise HTTPException(403, "That avatar is still locked")
    if "theme" in d and (d["theme"] not in prog.THEMES or prog.THEMES[d["theme"]] > lv):
        raise HTTPException(403, "That theme is still locked")
    if "nature_env" in d and d["nature_env"] not in NATURE_ENVS:
        raise HTTPException(422, "Unknown environment")
    if "nature_season" in d and d["nature_season"] not in SEASONS:
        raise HTTPException(422, "Unknown season")
    for k, v in d.items():
        setattr(p, k, v)
    db.commit()
    return me_payload(db, user)


class UsernameIn(BaseModel):
    username: str
    @field_validator("username")
    @classmethod
    def _u(cls, v):
        if not USERNAME_RE.match(v):
            raise ValueError("Username: 3–24 letters, numbers, _ or -")
        return v


@router.post("/me/username")
def change_username(data: UsernameIn, user: models.User = Depends(current_user),
                    db: Session = Depends(get_db)):
    clash = db.query(models.User).filter(models.User.username.ilike(data.username),
                                         models.User.id != user.id).first()
    if clash:
        raise HTTPException(409, "That username is taken")
    user.username = data.username
    db.commit()
    return me_payload(db, user)


class PasswordIn(BaseModel):
    current_password: str
    new_password: str
    @field_validator("new_password")
    @classmethod
    def _p(cls, v): return check_password_strength(v)


@router.post("/me/password")
def change_password(data: PasswordIn, user: models.User = Depends(current_user),
                    db: Session = Depends(get_db)):
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(403, "Current password is incorrect")
    user.password_hash = hash_password(data.new_password)
    db.commit()
    return {"message": "Password changed"}


# ───────────────────────── lessons ─────────────────────────
def _progress_map(db, uid):
    return {r.lesson_id: r for r in db.query(models.LessonProgress).filter_by(user_id=uid)}


def _unlocked(done: set) -> set:
    """Stage N opens when every lesson of stage N-1 is complete; lessons inside a stage are sequential."""
    open_ids, prev_complete = set(), True
    for s in STAGES:
        if not prev_complete:
            break
        prior_ok = True
        for l in s["lessons"]:
            if prior_ok:
                open_ids.add(l["id"])
            prior_ok = prior_ok and l["id"] in done
        prev_complete = all(l["id"] in done for l in s["lessons"])
    return open_ids


@router.get("/lessons")
def get_lessons(user: models.User = Depends(current_user), db: Session = Depends(get_db)):
    pm = _progress_map(db, user.id)
    done = {k for k, v in pm.items() if v.completed}
    open_ids = _unlocked(done)
    out = []
    for s in STAGES:
        lessons = []
        for l in s["lessons"]:
            pr = pm.get(l["id"])
            lessons.append({**l, "unlocked": l["id"] in open_ids, "completed": l["id"] in done,
                            "best_accuracy": round(pr.best_accuracy, 1) if pr else 0,
                            "best_wpm": round(pr.best_wpm, 1) if pr else 0,
                            "attempts": pr.attempts if pr else 0, "xp": lesson_xp(l["id"])})
        n_done = sum(1 for l in lessons if l["completed"])
        out.append({"id": s["id"], "name": s["name"], "explain": s["explain"],
                    "required_accuracy": s["required_accuracy"], "xp_reward": s["xp_reward"],
                    "completed": n_done == len(lessons), "completed_count": n_done,
                    "unlocked": lessons[0]["unlocked"], "lessons": lessons})
    return {"stages": out}


# ───────────────────────── results ─────────────────────────
class ResultIn(BaseModel):
    mode: str = Field(pattern="^(lesson|practice|nature|daily)$")
    ref: str | None = Field(None, max_length=32)
    correct_chars: int = Field(ge=0, le=20000)
    incorrect_chars: int = Field(ge=0, le=20000)
    duration_sec: float = Field(gt=0, le=3600)
    consistency: float = Field(0, ge=0, le=100)
    text_length: int | None = Field(None, ge=0, le=20000)


def _metrics(correct, incorrect, secs):
    total = correct + incorrect
    acc = 100.0 * correct / total if total else 0.0
    cpm = correct / (secs / 60)
    return round(cpm / 5, 1), round(cpm, 1), round(acc, 1)


def _plausible(cpm):
    if cpm > MAX_CPM:
        raise HTTPException(422, "Result rejected: typing speed is not plausible")


def daily_text(d: date) -> str:
    pool = [
        "Small steps every day lead to big results, so keep your fingers moving and your mind calm.",
        "The best typists are not the fastest at first; they are the ones who show up every single day.",
        "A gentle breeze carried cherry blossom petals across the quiet river while the town woke up.",
        "Focus on accuracy first, because speed always follows when your fingers know where to go.",
        "Under the golden maple leaves, a young adventurer opened a map and began a long journey.",
        "Precision, rhythm, and patience: three simple ideas that turn practice into real skill.",
        "Snow fell softly on the village rooftops as lanterns glowed warm against the evening sky.",
    ]
    h = int(hashlib.sha256(d.isoformat().encode()).hexdigest(), 16)
    return pool[h % len(pool)]


@router.get("/daily")
def daily(user: models.User = Depends(current_user)):
    d = date.today()
    return {"date": d.isoformat(), "text": daily_text(d), "target_accuracy": 95,
            "bonus_xp": 60, "completed": user.profile.last_challenge_done == d}


@router.post("/results")
def post_result(data: ResultIn, user: models.User = Depends(current_user),
                db: Session = Depends(get_db)):
    wpm, cpm, acc = _metrics(data.correct_chars, data.incorrect_chars, data.duration_sec)
    _plausible(cpm)
    p, extra = user.profile, {}
    base, lesson_done = 0, False

    if data.mode == "lesson":
        lesson = LESSON_INDEX.get(data.ref or "")
        if not lesson:
            raise HTTPException(422, "Unknown lesson")
        pm = _progress_map(db, user.id)
        done = {k for k, v in pm.items() if v.completed}
        if data.ref not in _unlocked(done):
            raise HTTPException(403, "Lesson is locked — finish the previous lesson first")
        stage = STAGE_INDEX[lesson["stage"]]
        finished = data.correct_chars >= len(lesson["text"]) * 0.95
        row = pm.get(data.ref) or models.LessonProgress(user_id=user.id, stage=stage["id"],
                                                         lesson_id=data.ref)
        db.add(row)
        row.attempts = (row.attempts or 0) + 1
        row.best_accuracy = max(row.best_accuracy or 0, acc)
        row.best_wpm = max(row.best_wpm or 0, wpm)
        passed = finished and acc >= stage["required_accuracy"]
        if passed and not row.completed:
            row.completed, row.completed_at, lesson_done = True, datetime.now(timezone.utc).replace(tzinfo=None), True
            base = lesson_xp(data.ref)
            stage_lessons = [l["id"] for l in stage["lessons"]]
            if all((i == data.ref) or (i in done) for i in stage_lessons):
                base += stage["xp_reward"]
                extra["stage_completed"] = stage["id"]
        extra.update({"passed": passed, "required_accuracy": stage["required_accuracy"],
                      "lesson_completed": lesson_done})
    elif data.mode == "daily":
        d = date.today()
        if data.ref != d.isoformat():
            raise HTTPException(422, "Daily challenge is for today only")
        if p.last_challenge_done != d and acc >= 95 and data.correct_chars >= len(daily_text(d)) * 0.95:
            p.last_challenge_done, base = d, 60
            extra["daily_bonus"] = 60

    xp = prog.session_xp(wpm, acc, data.correct_chars, base)
    if data.mode == "lesson" and not lesson_done:
        xp = min(xp, 15)  # replaying/failing a lesson gives only a small amount
    rec = models.TypingResult(user_id=user.id, mode=data.mode, ref=data.ref, wpm=wpm, cpm=cpm,
                              accuracy=acc, correct_chars=data.correct_chars,
                              incorrect_chars=data.incorrect_chars, duration_sec=data.duration_sec,
                              consistency=data.consistency, xp_earned=xp)
    db.add(rec)
    reward = prog.award(db, user, xp)
    db.commit()
    return {"result": {"wpm": wpm, "cpm": cpm, "accuracy": acc}, **extra, **reward}


class GameIn(BaseModel):
    game_id: str
    outcome: str = Field(pattern="^(win|lose)$")
    score: int = Field(ge=0, le=10_000_000)
    correct_chars: int = Field(ge=0, le=20000)
    incorrect_chars: int = Field(ge=0, le=20000)
    duration_sec: float = Field(gt=0, le=3600)
    opponent: str | None = None


@router.post("/games/records")
def post_game(data: GameIn, user: models.User = Depends(current_user),
              db: Session = Depends(get_db)):
    if data.game_id not in GAME_IDS:
        raise HTTPException(422, "Unknown game")
    if data.opponent and data.opponent not in AI_LEVELS:
        raise HTTPException(422, "Unknown opponent level")
    wpm, cpm, acc = _metrics(data.correct_chars, data.incorrect_chars, data.duration_sec)
    _plausible(cpm)
    mult = AI_LEVELS.get(data.opponent or "intermediate")
    base = (20 if data.outcome == "win" else 5) * mult
    xp = prog.session_xp(wpm, acc, data.correct_chars, int(base))
    db.add(models.GameRecord(user_id=user.id, game_id=data.game_id, outcome=data.outcome,
                             score=data.score, wpm=wpm, accuracy=acc,
                             duration_sec=data.duration_sec, opponent=data.opponent, xp_earned=xp))
    reward = prog.award(db, user, xp)
    db.commit()
    return {"result": {"wpm": wpm, "cpm": cpm, "accuracy": acc}, **reward}


@router.post("/rewards/daily")
def claim_daily(user: models.User = Depends(current_user), db: Session = Depends(get_db)):
    p, today = user.profile, date.today()
    if p.last_daily_claim == today:
        raise HTTPException(409, "Daily reward already claimed")
    p.last_daily_claim = today
    prog.touch_streak(p, today)
    xp = 25 + min(p.streak, 10) * 5
    reward = prog.award(db, user, xp)
    db.commit()
    return reward


# ───────────────────────── stats ─────────────────────────
@router.get("/stats")
def stats(range: str = "weekly", user: models.User = Depends(current_user),
          db: Session = Depends(get_db)):
    if range not in ("daily", "weekly", "monthly", "all"):
        raise HTTPException(422, "range must be daily, weekly, monthly or all")
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    since = {"daily": now - timedelta(days=1), "weekly": now - timedelta(days=7),
             "monthly": now - timedelta(days=30), "all": datetime(2000, 1, 1)}[range]
    R, G = models.TypingResult, models.GameRecord
    rows = [(r.created_at, r.wpm, r.accuracy, r.duration_sec, "practice") for r in
            db.query(R).filter(R.user_id == user.id, R.created_at >= since)]
    rows += [(g.created_at, g.wpm, g.accuracy, g.duration_sec, "game") for g in
             db.query(G).filter(G.user_id == user.id, G.created_at >= since)]
    rows.sort(key=lambda x: x[0])
    buckets = defaultdict(list)
    for t, wpm, acc, dur, _ in rows:
        if range == "daily":
            key = t.strftime("%H:00")
        elif range == "all" and (rows[-1][0] - rows[0][0]).days > 60:
            key = (t - timedelta(days=t.weekday())).strftime("%Y-%m-%d")  # weekly buckets
        else:
            key = t.strftime("%Y-%m-%d")
        buckets[key].append((wpm, acc, dur))
    series = [{"label": k, "avg_wpm": round(sum(x[0] for x in v) / len(v), 1),
               "best_wpm": round(max(x[0] for x in v), 1),
               "avg_accuracy": round(sum(x[1] for x in v) / len(v), 1),
               "minutes": round(sum(x[2] for x in v) / 60, 1), "sessions": len(v)}
              for k, v in buckets.items()]
    games = db.query(G.game_id, func.count(G.id), func.sum(G.outcome == "win"),
                     func.max(G.score), func.avg(G.wpm), func.avg(G.accuracy)) \
        .filter(G.user_id == user.id).group_by(G.game_id).all()
    pm = _progress_map(db, user.id)
    done = {k for k, v in pm.items() if v.completed}
    stage_prog = [{"stage": s["id"], "name": s["name"], "total": len(s["lessons"]),
                   "completed": sum(1 for l in s["lessons"] if l["id"] in done)} for s in STAGES]
    best = db.query(R).filter(R.user_id == user.id).order_by(R.wpm.desc()).first()
    best_acc = db.query(func.max(R.accuracy)).filter(R.user_id == user.id,
                                                      R.correct_chars >= 20).scalar()
    longest = db.query(func.max(R.duration_sec)).filter(R.user_id == user.id).scalar()
    return {
        "range": range, "series": series, "totals": _totals(db, user.id),
        "records": {"best_wpm": round(best.wpm, 1) if best else 0,
                    "best_accuracy": round(best_acc or 0, 1),
                    "longest_session_sec": round(longest or 0),
                    "best_streak": user.profile.best_streak},
        "games": [{"game_id": g[0], "plays": g[1], "wins": int(g[2] or 0), "best_score": g[3],
                   "avg_wpm": round(g[4], 1), "avg_accuracy": round(g[5], 1)} for g in games],
        "lesson_progress": stage_prog,
        "recent": [{"mode": r.mode, "wpm": r.wpm, "accuracy": r.accuracy,
                    "at": r.created_at.isoformat()} for r in
                   db.query(R).filter(R.user_id == user.id).order_by(R.id.desc()).limit(8)],
    }
