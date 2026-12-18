// Feedback storage and anonymous counts (Dev, 18 Dec). A pretend Redis, a pretend AI: no network.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as eventPOST } from "../../app/api/event/route";
import { POST as feedbackPOST } from "../../app/api/feedback/route";
import { POST as requirementsPOST } from "../../app/api/requirements/route";
import { SAMPLE_JOB_POST } from "../../components/s1Copy";
import { todayIST } from "./checks";
import { countEvent } from "./metrics";
import { memoryStore, setStoreForTests, type Store } from "./store";

// The pretend AI for live checks: quotes the job post's "- " lines.
vi.mock("@/lib/ai/run", async (original) => {
  const real = await original<typeof import("@/lib/ai/run")>();
  return {
    ...real,
    askRequirements: vi.fn(async (jobPost: string) => ({
      requirements: jobPost
        .split("\n")
        .filter((line) => line.startsWith("- "))
        .map((line) => ({ requirement: line.slice(2), job_post_line: line.slice(2), must_have: false })),
      blockers: [],
    })),
  };
});

// A pretend Redis that also remembers every write, so the tests can see what was saved.
let store: Store;
let writes: { key: string; value: string; ttl: number }[];
let expires: { key: string; ttl: number }[];
function recordingStore(): Store {
  const inner = memoryStore();
  return {
    ...inner,
    set: (key, value, ttl, nx) => {
      writes.push({ key, value, ttl });
      return inner.set(key, value, ttl, nx);
    },
    expire: (key, ttl) => {
      expires.push({ key, ttl });
      return inner.expire(key, ttl);
    },
  };
}

beforeEach(() => {
  vi.stubEnv("AI_MODE", "mock");
  vi.stubEnv("AI_MOCK_DELAY", "0");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("VERCEL_ENV", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("No network in tests"));
  writes = [];
  expires = [];
  store = recordingStore();
  setStoreForTests(store);
});
afterEach(() => {
  setStoreForTests(undefined);
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const DEVICE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const LIVE_CHECK = "l_11111111-1111-4111-8111-111111111111";
const DEMO_CHECK = "d_22222222-2222-4222-8222-222222222222";
const DAY = 24 * 3600;

function post(handler: (r: Request) => Promise<Response>, body: object, headers: Record<string, string> = {}) {
  return handler(
    new Request("http://localhost:3000/api/x", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", cookie: `rev_did=${DEVICE}`, ...headers },
      body: JSON.stringify(body),
    }),
  );
}
const saved = () => writes.filter((w) => w.key.startsWith("development:feedback:"));
const metric = async (name: string, when: "day" | "total" = "day") =>
  Number((await store.get(`development:metric:${name}:${when === "day" ? todayIST() : "total"}`)) ?? 0);
const settle = () => new Promise((r) => setTimeout(r, 20)); // counts run after the answer

describe("feedback: what is saved", () => {
  it("rating, comment, email, date, source: nothing else, deleted after 365 days", async () => {
    const res = await post(feedbackPOST, { rating: 4, comment: "  Clear and honest  ", email: " me@example.com ", checkId: LIVE_CHECK });
    expect(await res.json()).toEqual({ ok: true });
    expect(saved()).toHaveLength(1);
    const [entry] = saved();
    expect(entry.key).toMatch(/^development:feedback:[0-9a-f-]{36}$/);
    expect(entry.ttl).toBe(365 * DAY);
    const record = JSON.parse(entry.value);
    expect(record).toEqual({ rating: 4, comment: "Clear and honest", email: "me@example.com", date: todayIST(), source: "own" });
    // Never the browser ID or the check ID, in the value or the key.
    expect(entry.key + entry.value).not.toContain(DEVICE);
    expect(entry.key + entry.value).not.toContain(LIVE_CHECK.slice(2));
  });

  it("empty comment and email are left out; the sample is saved as source: sample", async () => {
    await post(feedbackPOST, { rating: 5, comment: "  ", email: "", checkId: DEMO_CHECK });
    expect(JSON.parse(saved()[0].value)).toEqual({ rating: 5, date: todayIST(), source: "sample" });
  });

  it("anything else in the request is refused (no resume, job post or answers)", async () => {
    const res = await post(feedbackPOST, { rating: 3, resume: "MY RESUME" });
    expect(res.status).toBe(400);
    expect(saved()).toHaveLength(0);
  });

  it("comment: 1000 characters OK, 1001 refused", async () => {
    expect((await post(feedbackPOST, { rating: 3, comment: "a".repeat(1000) })).status).toBe(200);
    expect((await post(feedbackPOST, { rating: 3, comment: "a".repeat(1001) })).status).toBe(400);
    expect(saved()).toHaveLength(1);
  });

  it("a bad email or a rating outside 1–5 is refused, nothing saved", async () => {
    expect((await post(feedbackPOST, { rating: 3, email: "not an email" })).status).toBe(400);
    expect((await post(feedbackPOST, { rating: 3, email: "me@example" })).status).toBe(400);
    expect((await post(feedbackPOST, { rating: 0 })).status).toBe(400);
    expect((await post(feedbackPOST, { rating: 6 })).status).toBe(400);
    expect(saved()).toHaveLength(0);
  });

  it("other websites can't send feedback", async () => {
    const res = await post(feedbackPOST, { rating: 3 }, { origin: "https://evil.example" });
    expect(res.status).toBe(400);
    expect(saved()).toHaveLength(0);
  });
});

describe("feedback: 3 per browser per day", () => {
  it("the 4th gets feedback_limit and nothing is saved", async () => {
    for (let i = 0; i < 3; i++) expect((await post(feedbackPOST, { rating: 4 })).status).toBe(200);
    const fourth = await post(feedbackPOST, { rating: 4 });
    expect([fourth.status, (await fourth.json()).error]).toEqual([429, "feedback_limit"]);
    expect(saved()).toHaveLength(3);
    const limitKey = `development:lim:fb:${DEVICE}:${todayIST()}`;
    expect(await store.get(limitKey)).toBe("3");
    expect(expires.find((e) => e.key === limitKey)?.ttl).toBe(48 * 3600);
  });
});

describe("feedback: database down is NOT fail open", () => {
  it("Redis fails → feedback_failed, nothing claimed saved, today's try given back", async () => {
    const inner = memoryStore();
    setStoreForTests({ ...inner, set: () => Promise.reject(new Error("down")) });
    const res = await post(feedbackPOST, { rating: 4 });
    expect([res.status, (await res.json())]).toEqual([503, { ok: false, error: "feedback_failed" }]);
    expect(await inner.get(`development:lim:fb:${DEVICE}:${todayIST()}`)).toBe("0");
  });

  it("no database at all → feedback_failed", async () => {
    setStoreForTests(null);
    const res = await post(feedbackPOST, { rating: 4 });
    expect((await res.json()).error).toBe("feedback_failed");
  });

  it("Redis slower than 1.5s → feedback_failed", async () => {
    vi.useFakeTimers();
    setStoreForTests({ ...memoryStore(), incr: () => new Promise(() => {}) });
    const pending = post(feedbackPOST, { rating: 4 });
    await vi.advanceTimersByTimeAsync(1600);
    expect((await (await pending).json()).error).toBe("feedback_failed");
    vi.useRealTimers();
  });
});

describe("anonymous counts", () => {
  it("downloads / wrong_match: +1 on today and on the total; today's key lives 400 days", async () => {
    await post(eventPOST, { event: "downloads", checkId: LIVE_CHECK });
    await post(eventPOST, { event: "downloads", checkId: LIVE_CHECK });
    await post(eventPOST, { event: "wrong_match", checkId: LIVE_CHECK });
    await settle();
    expect([await metric("downloads"), await metric("downloads", "total"), await metric("wrong_match")]).toEqual([2, 2, 1]);
    expect(expires.find((e) => e.key === `development:metric:downloads:${todayIST()}`)?.ttl).toBe(400 * DAY);
    expect(expires.some((e) => e.key.endsWith(":total"))).toBe(false); // totals never expire
  });

  it("gap_filled_first counts once per check", async () => {
    await post(eventPOST, { event: "gap_filled_first", checkId: LIVE_CHECK });
    await post(eventPOST, { event: "gap_filled_first", checkId: LIVE_CHECK });
    await post(eventPOST, { event: "gap_filled_first", checkId: "l_33333333-3333-4333-8333-333333333333" });
    await settle();
    expect(await metric("gap_filled_first", "total")).toBe(2);
  });

  it("the sample (demo check) and missing check IDs are never counted", async () => {
    await post(eventPOST, { event: "downloads", checkId: DEMO_CHECK });
    await post(eventPOST, { event: "downloads" });
    await post(feedbackPOST, { rating: 4, checkId: DEMO_CHECK });
    await post(requirementsPOST, { jobPost: SAMPLE_JOB_POST, resumeIsSample: true });
    await settle();
    expect([await metric("downloads", "total"), await metric("feedback_sent", "total"), await metric("checks_started", "total")]).toEqual([0, 0, 0]);
  });

  it("the sample has its own counts: sample_checks_started, sample_downloads", async () => {
    await post(requirementsPOST, { jobPost: SAMPLE_JOB_POST, resumeIsSample: true });
    await post(eventPOST, { event: "downloads", checkId: DEMO_CHECK });
    await post(eventPOST, { event: "wrong_match", checkId: DEMO_CHECK }); // other sample events: not counted
    await settle();
    expect([await metric("sample_checks_started"), await metric("sample_checks_started", "total"), await metric("sample_downloads")]).toEqual([1, 1, 1]);
    expect([await metric("checks_started", "total"), await metric("downloads", "total"), await metric("wrong_match", "total")]).toEqual([0, 0, 0]);
  });

  it("checks_started and feedback_sent count own input", async () => {
    vi.stubEnv("AI_MODE", "live");
    const res = await post(requirementsPOST, { jobPost: "Picker\n\n- Pack orders\n- Load trucks", resumeIsSample: false });
    expect((await res.json()).demo).toBe(false);
    await post(feedbackPOST, { rating: 4, checkId: LIVE_CHECK });
    await settle();
    expect([await metric("checks_started"), await metric("feedback_sent")]).toEqual([1, 1]);
  });

  it("an unknown event name is refused", async () => {
    expect((await post(eventPOST, { event: "resume_text", checkId: LIVE_CHECK })).status).toBe(400);
  });

  it("counting never breaks the flow: Redis errors are skipped silently", async () => {
    setStoreForTests({ ...memoryStore(), incr: () => Promise.reject(new Error("down")), set: () => Promise.reject(new Error("down")) });
    await expect(countEvent("downloads")).resolves.toBeUndefined();
    await expect(countEvent("gap_filled_first", { once: LIVE_CHECK })).resolves.toBeUndefined();
    const res = await post(eventPOST, { event: "downloads", checkId: LIVE_CHECK });
    expect(await res.json()).toEqual({ ok: true });
    setStoreForTests(null);
    await expect(countEvent("downloads")).resolves.toBeUndefined();
  });
});
