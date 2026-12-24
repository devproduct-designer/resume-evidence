// SERVER ONLY. Free-check limits, the browser's random ID, and demo vs live.
// Stores only random IDs, dates and counters. Never resume or job-post text, never an IP.
import { isSampleJobPost, isSampleResume as isRawSampleResume, sameText, SAMPLE_RESUME } from "@/components/s1Copy";
import { hideContactDetails } from "@/components/s2s3Copy";
import { isExcluded } from "./excluded";
import { isLive } from "./mode";
import { AiError } from "./run";
import { getStore, logNotConfigured, notConfigured, withTimeout, type Store } from "./store";

// ---------- Numbers (Dev, 18 Dec) ----------
export const DEVICE_DAILY_LIMIT = 5; // live checks per browser per day
export const GLOBAL_DAILY_LIMIT = 40; // live checks per day, everyone together
export const GAP_CALLS_PER_CHECK = 30; // gap-chat AI requests per check (questions = 1, one draft = 1)
const DAY_COUNT_TTL = 48 * 3600; // day counters delete themselves after 48h
const CHECK_TTL = 2 * 3600; // a check ID is valid for 2h after its last use (sliding)
const DAYS_TTL = 90 * 24 * 3600; // "which days did this browser come" lives 90 days

// ---------- The browser's random ID (cookie) ----------

/*
  rev_did: a random UUID. HttpOnly (page scripts can't read it), Secure in
  production, SameSite=Lax, 180 days. It holds nothing about the person.
  Set by the server on the first API call that comes without it.
*/
export const DEVICE_COOKIE = "rev_did";
const DEVICE_MAX_AGE = 180 * 24 * 3600;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Device = { id: string; isNew: boolean };

export function deviceFrom(request: { headers: Pick<Headers, "get"> }): Device {
  const cookie = request.headers.get("cookie") ?? "";
  const value = cookie
    .split(";")
    .map((part) => part.trim().split("="))
    .find(([name]) => name === DEVICE_COOKIE)?.[1];
  if (value && UUID.test(value)) return { id: value.toLowerCase(), isNew: false };
  return { id: crypto.randomUUID(), isNew: true }; // missing or not ours: a new random ID
}

// Adds the cookie to a response when this browser didn't have one yet.
export function withDevice(response: Response, device: Device): Response {
  if (!device.isNew) return response;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `${DEVICE_COOKIE}=${device.id}; Path=/; Max-Age=${DEVICE_MAX_AGE}; HttpOnly; SameSite=Lax${secure}`,
  );
  return response;
}

// ---------- Days (India time) ----------

// "2026-12-19": the date in Asia/Kolkata. A new day (and 5 new checks) starts at midnight IST.
export function todayIST(now = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

// ---------- Keys ----------

// Every key starts with the environment, so localhost and preview tests
// never use up production's checks (Dev, 18 Dec).
function key(...parts: string[]): string {
  return [process.env.VERCEL_ENV || "development", ...parts].join(":");
}
const keys = {
  device: (id: string, day: string) => key("lim", "dev", id, day),
  global: (day: string) => key("lim", "global", day),
  check: (checkId: string) => key("check", checkId),
  gapCalls: (checkId: string) => key("check", checkId, "gap"),
  refunded: (checkId: string) => key("check", checkId, "refunded"),
  days: (id: string) => key("days", id),
  devicesTotal: () => key("metric", "devices_total"),
  devicesReturning: () => key("metric", "devices_returning"),
};

// ---------- Switches ----------

// LIMITS_OFF=1 turns limits off on your laptop (for evals). Ignored on Vercel.
export function limitsOff(): boolean {
  return process.env.LIMITS_OFF === "1" && !process.env.VERCEL;
}

// Redis failed or was slow: the check runs anyway, without counting (fail open).
// One log line, no user data. On Vercel without the Upstash settings the line
// is LIMITS_NOT_CONFIGURED instead (logged once).
function storeDown() {
  if (notConfigured()) return logNotConfigured();
  console.warn("LIMITS_DB_DOWN");
}

// ---------- Demo or live ----------

export type Mode = "demo" | "live";

// The sample resume as typed, or with phone/email already hidden ("Hide while checking").
export function isSampleResume(text: string): boolean {
  return isRawSampleResume(text) || sameText(text, hideContactDetails(SAMPLE_RESUME));
}

/*
  Stage 1 decides the mode of the whole check. Stage 1 never sees the resume
  (privacy), so the browser says only "the resume is the sample: yes/no".
  Stage 2 checks that answer against the real resume.
  - sample job post + sample resume → demo: saved answers, no AI, never counted
  - own input + AI_MODE=live → live: real AI, counted
  - own input in demo mode → "Demo mode works only with the sample"
  - ?mock=… test scenarios in demo mode: demo with any input (testing only)
*/
export function checkMode(jobPost: string, resumeIsSample: boolean, mock: string): Mode {
  if (isSampleJobPost(jobPost) && resumeIsSample) return "demo";
  if (isLive()) return "live";
  if (mock) return "demo";
  throw new AiError("demo_only");
}

// Stage 2: the resume must match what stage 1 was told.
export function checkResumeFits(mode: Mode, resume: string, mock: string) {
  if (mode === "demo" && !isSampleResume(resume) && !(mock && !isLive())) throw new AiError("demo_only");
  if (mode === "live" && !isLive()) throw new AiError("demo_only"); // AI_MODE changed during the check
}

// ---------- Starting a check (stage 1) ----------

// "l_…" live or "d_…" demo + a random UUID. The letter is only used while Redis is down.
const CHECK_ID = /^[ld]_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type CheckRecord = { d: string; m: Mode; day: string };

/*
  A live check: INCR the browser's count and everyone's count, each checked
  against its limit; over → DECR back and refuse. Demo checks are never counted.
  Then the check ID is stored for 2h, linked to this browser.
*/
export async function startCheck(deviceId: string, mode: Mode, now = Date.now()): Promise<{ checkId: string; counted: boolean }> {
  const checkId = `${mode === "live" ? "l" : "d"}_${crypto.randomUUID()}`;
  const day = todayIST(now);
  const store = getStore();
  if (!store) {
    storeDown();
    return { checkId, counted: false };
  }
  const count = mode === "live" && !limitsOff();
  try {
    if (count) await countCheck(store, deviceId, day);
    const record: CheckRecord = { d: deviceId, m: mode, day };
    await withTimeout(store.set(keys.check(checkId), JSON.stringify(record), CHECK_TTL));
    if (count) await countReturning(store, deviceId, day);
    return { checkId, counted: count };
  } catch (error) {
    if (error instanceof AiError) throw error; // a limit was reached
    storeDown();
    return { checkId, counted: false };
  }
}

async function countCheck(store: Store, deviceId: string, day: string) {
  const deviceKey = keys.device(deviceId, day);
  const mine = await withTimeout(store.incr(deviceKey));
  await withTimeout(store.expire(deviceKey, DAY_COUNT_TTL));
  if (mine > DEVICE_DAILY_LIMIT) {
    await withTimeout(store.decr(deviceKey));
    throw new AiError("limit_device");
  }
  const globalKey = keys.global(day);
  const everyone = await withTimeout(store.incr(globalKey));
  await withTimeout(store.expire(globalKey, DAY_COUNT_TTL));
  if (everyone > GLOBAL_DAILY_LIMIT) {
    await withTimeout(store.decr(globalKey));
    await withTimeout(store.decr(deviceKey));
    throw new AiError("limit_global");
  }
}

/*
  Returning browsers (anonymous): the days this browser ran a counted check.
  First day ever → devices_total + 1. Exactly a 2nd day → devices_returning + 1.
  Nothing else is stored. Browsers excluded on /admin are skipped.
*/
async function countReturning(store: Store, deviceId: string, day: string) {
  if (await isExcluded(store, deviceId)) return;
  const daysKey = keys.days(deviceId);
  const added = await withTimeout(store.sadd(daysKey, day));
  await withTimeout(store.expire(daysKey, DAYS_TTL));
  if (!added) return;
  const size = await withTimeout(store.scard(daysKey));
  if (size === 1) await withTimeout(store.incr(keys.devicesTotal()));
  if (size === 2) await withTimeout(store.incr(keys.devicesReturning()));
}

// ---------- Using a check (stage 2, gap chat) ----------

/*
  The check must exist and belong to this browser:
  - no ID, a made-up shape, or another browser's check → 403 check_invalid
  - a real-looking ID that Redis doesn't know (expired after 2h unused, or
    given back after an error) → 403 check_expired: "Start a new check"
  Every valid use resets the 2h (sliding expiry), so an active chat never expires.
  This closes the back door: no AI work without a check that stage 1 counted.
  Redis down: fail open, the mode comes from the ID's first letter.
  LIMITS_OFF (laptop only, for evals): a missing check ID is allowed.
*/
export async function verifyCheck(checkId: string | undefined, deviceId: string): Promise<{ mode: Mode }> {
  if (!checkId) {
    if (limitsOff()) return { mode: isLive() ? "live" : "demo" };
    throw new AiError("check_invalid");
  }
  if (!CHECK_ID.test(checkId)) throw new AiError("check_invalid");
  const fromId: Mode = checkId.startsWith("l_") ? "live" : "demo";
  const store = getStore();
  if (!store) {
    storeDown();
    return { mode: fromId };
  }
  let raw: string | null;
  try {
    raw = await withTimeout(store.get(keys.check(checkId)));
  } catch {
    storeDown();
    return { mode: fromId };
  }
  const record = parseRecord(raw);
  if (!record) throw new AiError("check_expired");
  if (record.d !== deviceId) throw new AiError("check_invalid");
  // Sliding expiry: 2 more hours from now (the gap counter keeps the same life).
  try {
    await withTimeout(store.expire(keys.check(checkId), CHECK_TTL));
    await withTimeout(store.expire(keys.gapCalls(checkId), CHECK_TTL));
  } catch {
    storeDown(); // the check is valid; only the extra time failed
  }
  return { mode: record.m };
}

function parseRecord(raw: string | null): CheckRecord | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw);
    return typeof r?.d === "string" && (r.m === "demo" || r.m === "live") && typeof r.day === "string" ? r : null;
  } catch {
    return null;
  }
}

// Gap chat: one more AI request for this check. Over 30 → gap_limit. Live checks only.
export async function countGapCall(checkId: string | undefined) {
  if (!checkId || limitsOff()) return;
  const store = getStore();
  if (!store) return storeDown();
  let n: number;
  try {
    const k = keys.gapCalls(checkId);
    n = await withTimeout(store.incr(k));
    await withTimeout(store.expire(k, CHECK_TTL));
  } catch {
    return storeDown();
  }
  if (n > GAP_CALLS_PER_CHECK) throw new AiError("gap_limit");
}

// ---------- Giving a check back ----------

// Our side failed (AI error, server error, an answer we can't use): not the person's fault.
const OUR_SIDE = new Set(["busy", "timeout", "bad_answer", "unexpected"]);
export function isOurFault(kind: string): boolean {
  return OUR_SIDE.has(kind);
}

/*
  The check failed on our side: both counts go down by 1 (only once per check),
  and the check ID stops working, so "Try again" starts a new, counted check.
  Demo checks were never counted, so nothing to give back.
*/
export async function refundCheck(checkId: string | undefined) {
  if (!checkId?.startsWith("l_") || limitsOff()) return;
  const store = getStore();
  if (!store) return;
  try {
    const record = parseRecord(await withTimeout(store.get(keys.check(checkId))));
    if (!record || record.m !== "live") return;
    const first = await withTimeout(store.set(keys.refunded(checkId), "1", CHECK_TTL, true));
    if (!first) return; // already given back
    await withTimeout(store.decr(keys.device(record.d, record.day)));
    await withTimeout(store.decr(keys.global(record.day)));
    await withTimeout(store.del(keys.check(checkId)));
  } catch {
    storeDown();
  }
}

// ---------- Health ----------

// One cheap PING. No counts, no user data.
// On Vercel without the Upstash settings: down, with the reason "not_configured".
export type LimitsHealth = { limits: "ok" } | { limits: "down"; reason?: "not_configured" };
export async function limitsHealth(): Promise<LimitsHealth> {
  if (notConfigured()) {
    logNotConfigured();
    return { limits: "down", reason: "not_configured" };
  }
  const store = getStore();
  if (!store) return { limits: "down" };
  try {
    await withTimeout(store.ping());
    return { limits: "ok" };
  } catch {
    return { limits: "down" };
  }
}
