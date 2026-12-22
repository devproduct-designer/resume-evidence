// Free-check limits (Dev, 18 Dec). A pretend Redis (memoryStore) and a pretend AI:
// these tests never reach the network or the real API.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as healthGET } from "../../app/api/health/route";
import { POST as gapPOST } from "../../app/api/gap/route";
import { POST as matchPOST } from "../../app/api/match/route";
import { POST as requirementsPOST } from "../../app/api/requirements/route";
import { SAMPLE_JOB_POST, SAMPLE_RESUME } from "../../components/s1Copy";
import {
  countGapCall,
  DEVICE_DAILY_LIMIT,
  GAP_CALLS_PER_CHECK,
  GLOBAL_DAILY_LIMIT,
  limitsOff,
  refundCheck,
  startCheck,
  todayIST,
  verifyCheck,
} from "./checks";
import * as fixtures from "./fixtures";
import { AiError } from "./run";
import { getStore, memoryStore, setStoreForTests, type Store } from "./store";

// The pretend AI: every "live" call answers at once with the saved answers.
// Same path the routes import ("@/lib/ai/run"), so their calls come here.
vi.mock("@/lib/ai/run", async (original) => {
  const real = await original<typeof import("@/lib/ai/run")>();
  return {
    ...real,
    // Quotes the job post it gets (its "- " lines), like the real AI must.
    askRequirements: vi.fn(async (jobPost: string) => ({
      requirements: jobPost
        .split("\n")
        .filter((line) => line.startsWith("- ") || line.startsWith("• "))
        .map((line) => ({ requirement: line.slice(2), job_post_line: line.slice(2), must_have: false })),
      blockers: [],
    })),
    askMatches: vi.fn(async () => fixtures.MATCH_GOOD),
    askGapQuestions: vi.fn(async (requirement: string) => fixtures.mockQuestions(requirement)),
  };
});
import { askMatches, askRequirements } from "@/lib/ai/run";
import { maxDuration as gapMax } from "../../app/api/gap/route";
import { maxDuration as matchMax } from "../../app/api/match/route";
import { maxDuration as requirementsMax } from "../../app/api/requirements/route";
import { CHECK_TIMEOUT_MS } from "../../components/s2s3Copy";
import { REQUEST_DEADLINE_MS, TRY_TIMEOUT_MS } from "./deadline";

let store: Store;
// The routes use the real clock, so the tests start from "now" too.
// The midnight test sets its own times.
let clock = Date.now();
beforeEach(() => {
  vi.stubEnv("AI_MODE", "mock");
  vi.stubEnv("AI_MOCK_DELAY", "0");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("LIMITS_OFF", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("VERCEL_ENV", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("No network in tests")); // never the real API
  clock = Date.now();
  store = memoryStore(() => clock);
  setStoreForTests(store);
});
afterEach(() => {
  setStoreForTests(undefined);
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const DEV_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const DEV_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const day = () => todayIST(clock);
const deviceCount = async (id: string) => Number((await store.get(`development:lim:dev:${id}:${day()}`)) ?? 0);
const globalCount = async () => Number((await store.get(`development:lim:global:${day()}`)) ?? 0);
const kind = (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof AiError ? e.kind : String(e)));
// A different random-looking device ID for each number.
const deviceNo = (n: number) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`;

describe("5 checks per browser, 40 for everyone, per day", () => {
  it("the 6th live check of a browser is refused, and the count stays at 5", async () => {
    for (let i = 0; i < DEVICE_DAILY_LIMIT; i++) expect(await kind(startCheck(DEV_A, "live", clock))).toBe("ok");
    expect(await kind(startCheck(DEV_A, "live", clock))).toBe("limit_device");
    expect(await deviceCount(DEV_A)).toBe(5);
    expect(await kind(startCheck(DEV_B, "live", clock))).toBe("ok"); // another browser still can
  });

  it("the 41st live check of the day (all browsers) is refused, and nothing is counted for it", async () => {
    for (let d = 0; d < GLOBAL_DAILY_LIMIT / DEVICE_DAILY_LIMIT; d++) {
      for (let i = 0; i < DEVICE_DAILY_LIMIT; i++) expect(await kind(startCheck(deviceNo(d), "live", clock))).toBe("ok");
    }
    expect(await globalCount()).toBe(40);
    expect(await kind(startCheck(DEV_A, "live", clock))).toBe("limit_global");
    expect(await globalCount()).toBe(40);
    expect(await deviceCount(DEV_A)).toBe(0); // given back: it didn't run
  });

  it("a new day starts at midnight India time (18:30 UTC)", async () => {
    clock = Date.parse("2026-12-19T18:29:59Z"); // 23:59:59 in India
    expect(todayIST(clock)).toBe("2026-12-19");
    for (let i = 0; i < DEVICE_DAILY_LIMIT; i++) await startCheck(DEV_A, "live", clock);
    expect(await kind(startCheck(DEV_A, "live", clock))).toBe("limit_device");
    clock = Date.parse("2026-12-19T18:30:00Z"); // 00:00 in India
    expect(todayIST(clock)).toBe("2026-12-20");
    expect(await kind(startCheck(DEV_A, "live", clock))).toBe("ok");
  });
});

describe("giving a check back when our side fails", () => {
  it("both counts go down by 1, only once, and the check ID stops working", async () => {
    const { checkId } = await startCheck(DEV_A, "live", clock);
    expect([await deviceCount(DEV_A), await globalCount()]).toEqual([1, 1]);
    await refundCheck(checkId);
    await refundCheck(checkId); // a second time changes nothing
    expect([await deviceCount(DEV_A), await globalCount()]).toEqual([0, 0]);
    expect(await kind(verifyCheck(checkId, DEV_A))).toBe("check_expired"); // "Start a new check"
  });

  it("route: the AI fails → the check is given back", async () => {
    vi.stubEnv("AI_MODE", "live");
    vi.mocked(askRequirements).mockRejectedValueOnce(new AiError("busy"));
    const res = await stage1(OWN_JOB_POST, false, DEV_A);
    expect((await res.json()).error).toBe("busy");
    expect([await deviceCount(DEV_A), await globalCount()]).toEqual([0, 0]);
  });

  it("route: matching times out on our side → given back, so Try again costs nothing extra", async () => {
    vi.stubEnv("AI_MODE", "live");
    for (let i = 0; i < DEVICE_DAILY_LIMIT - 1; i++) await startCheck(DEV_A, "live", clock); // 4 of 5 used
    const first = await (await stage1(OWN_JOB_POST, false, DEV_A)).json();
    vi.mocked(askMatches).mockRejectedValueOnce(new AiError("timeout"));
    const res = await route(matchPOST, { resume: "My own resume", requirements: first.requirements, checkId: first.checkId }, DEV_A);
    expect([res.status, (await res.json()).error]).toEqual([504, "timeout"]);
    expect(await deviceCount(DEV_A)).toBe(DEVICE_DAILY_LIMIT - 1);
    // Try again: a new check with the same inputs still fits in today's 5.
    expect((await stage1(OWN_JOB_POST, false, DEV_A)).status).toBe(200);
    expect(await deviceCount(DEV_A)).toBe(DEVICE_DAILY_LIMIT);
  });

  it("the browser waits longer than the server, or a timeout would look like Stop and stay counted", () => {
    expect(TRY_TIMEOUT_MS).toBeLessThan(REQUEST_DEADLINE_MS);
    for (const max of [requirementsMax, matchMax, gapMax]) {
      expect(REQUEST_DEADLINE_MS).toBeLessThan(max * 1000);
      expect(CHECK_TIMEOUT_MS).toBeGreaterThan(max * 1000);
    }
  });
});

describe("check ID: stage 2 and the gap chat need one, from the same browser", () => {
  it("missing, made up, or from another browser → check_invalid; unknown → check_expired", async () => {
    const { checkId } = await startCheck(DEV_A, "live", clock);
    expect(await kind(verifyCheck(undefined, DEV_A))).toBe("check_invalid");
    expect(await kind(verifyCheck("l_not-a-real-id", DEV_A))).toBe("check_invalid");
    expect(await kind(verifyCheck("l_" + crypto.randomUUID(), DEV_A))).toBe("check_expired"); // well formed, unknown
    expect(await kind(verifyCheck(checkId, DEV_B))).toBe("check_invalid");
    expect(await verifyCheck(checkId, DEV_A)).toEqual({ mode: "live" });
  });

  it("routes answer 403 without a valid check", async () => {
    const reqs = (await (await stage1(SAMPLE_JOB_POST, true, DEV_A)).json()).requirements;
    const match = await route(matchPOST, { resume: SAMPLE_RESUME, requirements: reqs }, DEV_A);
    expect([match.status, (await match.json()).error]).toEqual([403, "check_invalid"]);
    const gap = await route(gapPOST, { step: "questions", requirement: "SQL", jobPostLine: "SQL" }, DEV_A);
    expect([gap.status, (await gap.json()).error]).toEqual([403, "check_invalid"]);
  });

  it("another browser can't use my check ID", async () => {
    const first = await (await stage1(SAMPLE_JOB_POST, true, DEV_A)).json();
    const res = await route(matchPOST, { resume: SAMPLE_RESUME, requirements: first.requirements, checkId: first.checkId }, DEV_B);
    expect(res.status).toBe(403);
  });
});

describe("check ID expiry: 2h after its last use (sliding)", () => {
  const HOUR = 3600 * 1000;
  it("every valid use resets the 2h; 2h without use → check_expired", async () => {
    const { checkId } = await startCheck(DEV_A, "live", clock);
    clock += 1.9 * HOUR;
    expect(await verifyCheck(checkId, DEV_A)).toEqual({ mode: "live" }); // used: 2h again from here
    clock += 1.9 * HOUR; // 3h48 after the start, but only 1h54 after the last use
    expect(await verifyCheck(checkId, DEV_A)).toEqual({ mode: "live" });
    clock += 2 * HOUR + 1000; // 2h without use
    expect(await kind(verifyCheck(checkId, DEV_A))).toBe("check_expired");
  });

  it("another browser's use doesn't keep it alive (and stays check_invalid)", async () => {
    const { checkId } = await startCheck(DEV_A, "live", clock);
    clock += 1.9 * HOUR;
    expect(await kind(verifyCheck(checkId, DEV_B))).toBe("check_invalid");
    clock += 0.2 * HOUR;
    expect(await kind(verifyCheck(checkId, DEV_A))).toBe("check_expired");
  });

  it("route: the gap chat after expiry answers 403 check_expired", async () => {
    const first = await (await stage1(SAMPLE_JOB_POST, true, DEV_A)).json();
    // The route uses the real clock, so the expiry is simulated by removing the check.
    await store.del(`development:check:${first.checkId}`);
    const res = await route(gapPOST, { step: "questions", requirement: "SQL", jobPostLine: "SQL", checkId: first.checkId }, DEV_A);
    expect([res.status, (await res.json()).error]).toEqual([403, "check_expired"]);
  });
});

describe("production never uses the pretend database", () => {
  function onVercelWithoutUpstash() {
    setStoreForTests(undefined); // the real choice, not a test store
    vi.stubEnv("VERCEL", "1");
    for (const name of ["KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) vi.stubEnv(name, "");
  }

  it("on Vercel without the Upstash settings: no store at all", () => {
    onVercelWithoutUpstash();
    expect(getStore()).toBeNull();
  });

  it("on a laptop without them: the in-memory store", () => {
    setStoreForTests(undefined);
    for (const name of ["KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) vi.stubEnv(name, "");
    expect(getStore()).not.toBeNull();
  });

  it("health says down / not_configured; checks fail open; LIMITS_NOT_CONFIGURED logged once", async () => {
    onVercelWithoutUpstash();
    expect(await (await healthGET(get())).json()).toEqual({ limits: "down", reason: "not_configured" });
    const result = await startCheck(DEV_A, "live", clock);
    expect(result.counted).toBe(false);
    expect(await verifyCheck(result.checkId, DEV_A)).toEqual({ mode: "live" }); // stage 2 still works
    await healthGET(get());
    const lines = vi.mocked(console.warn).mock.calls.map((c) => c[0]);
    expect(lines.filter((l) => l === "LIMITS_NOT_CONFIGURED")).toHaveLength(1);
    expect(lines).not.toContain("LIMITS_DB_DOWN");
  });

  it("route: a live check on Vercel without Upstash still runs (uncounted)", async () => {
    onVercelWithoutUpstash();
    vi.stubEnv("AI_MODE", "live");
    const res = await stage1(OWN_JOB_POST, false, DEV_A);
    expect([res.status, (await res.json()).demo]).toEqual([200, false]);
  });
});

describe("gap chat: 30 AI requests per check", () => {
  it("the 31st is refused with gap_limit", async () => {
    const { checkId } = await startCheck(DEV_A, "live", clock);
    for (let i = 0; i < GAP_CALLS_PER_CHECK; i++) expect(await kind(countGapCall(checkId))).toBe("ok");
    expect(await kind(countGapCall(checkId))).toBe("gap_limit");
  });

  it("route, live: the 31st request answers 429 gap_limit", async () => {
    vi.stubEnv("AI_MODE", "live");
    const first = await (await stage1(OWN_JOB_POST, false, DEV_A)).json();
    const ask = () => route(gapPOST, { step: "questions", requirement: "SQL", jobPostLine: "SQL", checkId: first.checkId }, DEV_A);
    for (let i = 0; i < GAP_CALLS_PER_CHECK; i++) expect((await ask()).status).toBe(200);
    const last = await ask();
    expect([last.status, (await last.json()).error]).toEqual([429, "gap_limit"]);
  });

  it("demo checks (the sample) are never counted", async () => {
    const first = await (await stage1(SAMPLE_JOB_POST, true, DEV_A)).json();
    for (let i = 0; i < GAP_CALLS_PER_CHECK + 2; i++) {
      const res = await route(gapPOST, { step: "questions", requirement: "SQL", jobPostLine: "SQL", checkId: first.checkId }, DEV_A);
      expect(res.status).toBe(200);
    }
  });
});

describe("demo vs live", () => {
  it("sample job post + sample resume = demo: not counted, and still works after the limit", async () => {
    vi.stubEnv("AI_MODE", "live");
    for (let i = 0; i < DEVICE_DAILY_LIMIT; i++) await startCheck(DEV_A, "live", clock);
    const res = await stage1(SAMPLE_JOB_POST, true, DEV_A);
    const body = await res.json();
    expect([res.status, body.demo, body.requirements.length]).toEqual([200, true, 12]);
    expect(await deviceCount(DEV_A)).toBe(5);
    expect(vi.mocked(askRequirements).mock.calls.at(-1)?.[3]).toBe(false); // no live AI call
  });

  it("own input, live mode → counted live check; a 6th → 429 with the limit message kind", async () => {
    vi.stubEnv("AI_MODE", "live");
    for (let i = 0; i < DEVICE_DAILY_LIMIT; i++) {
      const res = await stage1(OWN_JOB_POST, false, DEV_A);
      expect((await res.json()).demo).toBe(false);
    }
    const sixth = await stage1(OWN_JOB_POST, false, DEV_A);
    expect([sixth.status, (await sixth.json()).error]).toEqual([429, "limit_device"]);
  });

  it("an edited sample counts as own input", async () => {
    vi.stubEnv("AI_MODE", "live");
    const res = await stage1(SAMPLE_JOB_POST + "\n• Night shifts", true, DEV_A);
    expect((await res.json()).demo).toBe(false);
    expect(await deviceCount(DEV_A)).toBe(1);
  });

  it("own input in demo (mock) mode → 403 demo_only, nothing counted, no AI", async () => {
    const calls = vi.mocked(askRequirements).mock.calls.length;
    const res = await stage1(OWN_JOB_POST, false, DEV_A);
    expect([res.status, (await res.json()).error]).toEqual([403, "demo_only"]);
    expect(await deviceCount(DEV_A)).toBe(0);
    expect(vi.mocked(askRequirements).mock.calls.length).toBe(calls);
  });

  it("sample job post + own resume in demo mode → demo_only too", async () => {
    const res = await stage1(SAMPLE_JOB_POST, false, DEV_A);
    expect((await res.json()).error).toBe("demo_only");
  });

  it("a demo check can't be used for an own resume in stage 2", async () => {
    vi.stubEnv("AI_MODE", "live");
    const first = await (await stage1(SAMPLE_JOB_POST, true, DEV_A)).json();
    const res = await route(matchPOST, { resume: "MY OWN RESUME\n• Ran a shop", requirements: first.requirements, checkId: first.checkId }, DEV_A);
    expect((await res.json()).error).toBe("demo_only");
  });
});

describe("the random-ID cookie", () => {
  it("is set on the first call: random ID only, HttpOnly, SameSite=Lax, 180 days", async () => {
    const res = await stage1(SAMPLE_JOB_POST, true, null);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^rev_did=[0-9a-f-]{36}; Path=\/; Max-Age=15552000; HttpOnly; SameSite=Lax$/);
    const again = await stage1(SAMPLE_JOB_POST, true, DEV_A);
    expect(again.headers.get("set-cookie")).toBeNull(); // already has one
  });

  it("is Secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const res = await stage1(SAMPLE_JOB_POST, true, null);
    expect(res.headers.get("set-cookie")).toContain("; Secure");
  });
});

describe("database down = fail open", () => {
  const broken: Store = {
    ...memoryStore(),
    incr: () => Promise.reject(new Error("down")),
    get: () => Promise.reject(new Error("down")),
    set: () => Promise.reject(new Error("down")),
    ping: () => Promise.reject(new Error("down")),
  };

  it("Redis errors → the check runs without counting, one LIMITS_DB_DOWN line", async () => {
    setStoreForTests(broken);
    const result = await startCheck(DEV_A, "live", clock);
    expect(result.counted).toBe(false);
    expect(result.checkId).toMatch(/^l_/);
    expect(console.warn).toHaveBeenCalledWith("LIMITS_DB_DOWN");
    expect(await verifyCheck(result.checkId, DEV_A)).toEqual({ mode: "live" }); // stage 2 works too
  });

  it("Redis slower than 1.5s → treated as down", async () => {
    vi.useFakeTimers();
    setStoreForTests({ ...memoryStore(), incr: () => new Promise(() => {}) }); // never answers
    const pending = startCheck(DEV_A, "live", clock);
    await vi.advanceTimersByTimeAsync(1600);
    expect((await pending).counted).toBe(false);
  });

  it("no database at all (on Vercel without the settings) → runs, not counted", async () => {
    setStoreForTests(null);
    expect((await startCheck(DEV_A, "live", clock)).counted).toBe(false);
  });
});

describe("GET /api/health", () => {
  it("ok / down, no counts, never cached", async () => {
    const ok = await healthGET(get());
    expect(await ok.json()).toEqual({ limits: "ok" });
    expect(ok.headers.get("cache-control")).toBe("no-store");
    setStoreForTests({ ...memoryStore(), ping: () => Promise.reject(new Error("down")) });
    expect(await (await healthGET(get())).json()).toEqual({ limits: "down" });
    setStoreForTests(null);
    expect(await (await healthGET(get())).json()).toEqual({ limits: "down" });
  });
});

describe("returning browsers (anonymous counts only)", () => {
  const metric = async (name: string) => Number((await store.get(`development:metric:${name}`)) ?? 0);
  it("first day → devices_total, a 2nd day → devices_returning (once)", async () => {
    await startCheck(DEV_A, "live", clock);
    await startCheck(DEV_A, "live", clock); // same day: nothing new
    expect([await metric("devices_total"), await metric("devices_returning")]).toEqual([1, 0]);
    clock += 24 * 3600 * 1000;
    await startCheck(DEV_A, "live", clock);
    expect([await metric("devices_total"), await metric("devices_returning")]).toEqual([1, 1]);
    clock += 24 * 3600 * 1000;
    await startCheck(DEV_A, "live", clock); // a 3rd day: still counted once
    expect(await metric("devices_returning")).toBe(1);
  });

  it("demo checks don't count", async () => {
    await startCheck(DEV_A, "demo", clock);
    expect(await metric("devices_total")).toBe(0);
  });
});

describe("keys and switches", () => {
  it("every key starts with the environment, so tests never use production's checks", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    await startCheck(DEV_A, "live", clock);
    expect(await store.get(`preview:lim:global:${day()}`)).toBe("1");
    expect(await store.get(`production:lim:global:${day()}`)).toBeNull();
  });

  it("LIMITS_OFF=1 works on a laptop, never on Vercel", () => {
    vi.stubEnv("LIMITS_OFF", "1");
    expect(limitsOff()).toBe(true);
    vi.stubEnv("VERCEL", "1");
    expect(limitsOff()).toBe(false);
  });
});

// ---------- helpers ----------

const get = () => new Request("http://localhost:3000/api/health");

const OWN_JOB_POST = `Warehouse Supervisor, Pune

What you'll do:
- Lead a team of 20 pickers and packers
- Plan daily dispatch schedules with transporters`;

// A route call from a browser with this random ID (null = no cookie yet).
function route(handler: (r: Request) => Promise<Response>, body: object, device: string | null) {
  const headers: Record<string, string> = { "content-type": "application/json", host: "localhost:3000" };
  if (device) headers.cookie = `rev_did=${device}`;
  return handler(new Request("http://localhost:3000/api/x", { method: "POST", headers, body: JSON.stringify(body) }));
}
function stage1(jobPost: string, resumeIsSample: boolean, device: string | null) {
  return route(requirementsPOST, { jobPost, resumeIsSample }, device);
}
