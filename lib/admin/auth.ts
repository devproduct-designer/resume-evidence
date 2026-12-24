// SERVER ONLY. Who may see /admin: one password (env ADMIN_PASSWORD), a signed 8-hour cookie,
// and a lock after 5 wrong tries.
import { createHmac, timingSafeEqual } from "node:crypto";
import { getStore, withTimeout } from "@/lib/ai/store";

export const ADMIN_COOKIE = "rev_admin";
export const SESSION_SECONDS = 8 * 3600; // signed in for 8 hours
export const MAX_WRONG_TRIES = 5; // per IP…
export const LOCK_SECONDS = 15 * 60; // …per 15 minutes

// Dev sets it in .env.local and on Vercel. Missing or empty = /admin is "Not configured".
// Read on the server only; never logged, never sent to the browser.
function adminPassword(): string | null {
  const value = process.env.ADMIN_PASSWORD;
  return value?.trim() ? value : null;
}
export function adminConfigured(): boolean {
  return adminPassword() !== null;
}

// A fingerprint that can only be made with the password. "purpose" keeps the uses apart.
function sign(password: string, purpose: string, text: string): string {
  return createHmac("sha256", password).update(`${purpose}:${text}`).digest("hex");
}
// Compares in the same time whether the first or the last letter is wrong,
// so the answer time gives nothing away.
function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// ---------- The session cookie ----------

/*
  "{when it ends}.{signature}". Nobody can change the end time without the
  password, and a new ADMIN_PASSWORD ends every open session at once.
*/
function sessionToken(password: string, now: number): string {
  const ends = String(now + SESSION_SECONDS * 1000);
  return `${ends}.${sign(password, "session", ends)}`;
}

export function isSignedIn(token: string | undefined, now = Date.now()): boolean {
  const password = adminPassword();
  if (!password || !token) return false;
  const [ends, signature, extra] = token.split(".");
  if (!/^\d{1,15}$/.test(ends) || !signature || extra !== undefined) return false;
  return same(signature, sign(password, "session", ends)) && Number(ends) > now;
}

// HttpOnly: page scripts can't read it. Secure: HTTPS only (browsers allow localhost).
// SameSite=Strict: never sent when another site opens or calls our pages.
export function sessionCookie(token: string): string {
  return `${ADMIN_COOKIE}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

// Signing out: the same cookie, empty and already over. Other signed-in browsers stay signed in.
export function endedSessionCookie(): string {
  return `${ADMIN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

// The session cookie of an API request.
export function sessionFrom(request: Request): string | undefined {
  return request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE}=`))
    ?.slice(ADMIN_COOKIE.length + 1);
}

// ---------- Signing in ----------

export type LoginResult = { result: "ok"; token: string } | { result: "wrong" | "locked" | "down" | "not_configured" };

// Vercel sets these headers itself, so a visitor can't fake them there.
export function clientIp(headers: Headers): string {
  return headers.get("x-real-ip")?.trim() || headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/*
  Each try is counted BEFORE the password is checked, so many tries at the same
  moment can't slip through. The right password clears the count.
  The IP itself is never stored: the key holds a fingerprint of it, deleted after 15 minutes.
  NOT fail open: without the database we can't count tries, so nobody gets in.
*/
export async function signIn(attempt: string, ip: string, now = Date.now()): Promise<LoginResult> {
  const password = adminPassword();
  if (!password) return { result: "not_configured" };
  const store = getStore();
  if (!store) return { result: "down" };
  const env = process.env.VERCEL_ENV || "development";
  const triesKey = `${env}:admin:tries:${sign(password, "ip", ip).slice(0, 32)}`;
  try {
    // Start at 0 with the 15 minutes already set (so the count can never stay forever), then +1.
    await withTimeout(store.set(triesKey, "0", LOCK_SECONDS, true));
    const tries = await withTimeout(store.incr(triesKey));
    if (tries === 1) await withTimeout(store.expire(triesKey, LOCK_SECONDS));
    if (tries > MAX_WRONG_TRIES) return { result: "locked" };
    if (!same(sign(password, "login", attempt), sign(password, "login", password))) return { result: "wrong" };
    await withTimeout(store.del(triesKey));
    return { result: "ok", token: sessionToken(password, now) };
  } catch {
    return { result: "down" };
  }
}
