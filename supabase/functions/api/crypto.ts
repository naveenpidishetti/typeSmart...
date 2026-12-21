const enc = new TextEncoder();

function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(str: string): Uint8Array {
  const pad = str.length % 4 ? "=".repeat(4 - (str.length % 4)) : "";
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100_000;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2_sha256$${iterations}$${toB64Url(salt)}$${toB64Url(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 1000) return false;
  const salt = fromB64Url(parts[2]);
  const expected = fromB64Url(parts[3]);
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    expected.length * 8,
  );
  return timingSafeEqual(new Uint8Array(bits), expected);
}

let cachedJwtKey: Promise<CryptoKey> | null = null;

function getJwtKey(): Promise<CryptoKey> {
  if (!cachedJwtKey) {
    cachedJwtKey = (async () => {
      const explicit = Deno.env.get("TYPESMART_JWT_SECRET");
      let rawSecret = explicit;
      if (!rawSecret) {
        const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
        const baseSecret =
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
          (secretKeysRaw ? JSON.parse(secretKeysRaw).default : "");
        if (!baseSecret) throw new Error("Missing signing key environment variable");
        const digest = await crypto.subtle.digest("SHA-256", enc.encode(`typesmart-jwt-v1:${baseSecret}`));
        rawSecret = toB64Url(new Uint8Array(digest));
      }
      return crypto.subtle.importKey(
        "raw",
        enc.encode(rawSecret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign", "verify"],
      );
    })();
  }
  return cachedJwtKey;
}

export async function signToken(userId: number, remember = false): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + (remember ? 30 * 86400 : 12 * 3600);
  const header = toB64Url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = toB64Url(enc.encode(JSON.stringify({ sub: String(userId), exp })));
  const msg = `${header}.${payload}`;
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await getJwtKey(), enc.encode(msg)));
  return `${msg}.${toB64Url(sig)}`;
}

export async function verifyToken(token: string): Promise<number | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const msg = `${parts[0]}.${parts[1]}`;
    const sig = fromB64Url(parts[2]);
    const ok = await crypto.subtle.verify("HMAC", await getJwtKey(), sig, enc.encode(msg));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64Url(parts[1])));
    if (!payload?.sub || typeof payload.exp !== "number") return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    const id = Number(payload.sub);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function randomToken(bytes = 24): string {
  return toB64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}
