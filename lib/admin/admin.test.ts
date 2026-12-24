// /admin (Dev, 24 Dec): password, lockout, read-only access, excluded browsers. A pretend Redis: no network.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as excludePOST } from "../../app/api/admin/exclude/route";
import { POST as loginPOST } from "../../app/api/admin/login/route";
import { POST as eventPOST } from "../../app/api/event/route";
import { POST as feedbackPOST } from "../../app/api/feedback/route";
import { metadata } from "../../app/admin/page";
import Funnel from "../../components/admin/Funnel";
import AdminDashboard from "../../components/admin/AdminDashboard";
import { startCheck, todayIST } from "../ai/checks";
import { countEvent } from "../ai/metrics";
import { memoryStore, setStoreForTests, type Store } from "../ai/store";
import { ADMIN_COOKIE, isSignedIn, LOCK_SECONDS, SESSION_SECONDS, signIn } from "./auth";
import { environmentFrom, percent, rangeDates, rangeFrom, readDashboard } from "./data";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }), usePathname: () => "/admin" }));

const PASSWORD = "a-made-up-test-password";
const DEVICE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const LIVE_CHECK = "l_11111111-1111-4111-8111-111111111111";
const DEMO_CHECK = "d_22222222-2222-4222-8222-222222222222";

let store: Store;
let clock: number;
let keysWritten: string[];
beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD", PASSWORD);
  vi.stubEnv("AI_MODE", "mock");
  vi.stubEnv("LIMITS_OFF", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("VERCEL_ENV", "production");
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("No network in tests"));
  clock = Date.now();
  keysWritten = [];
  const inner = memoryStore(() => clock);
  store = {
    ...inner,
    incr: (key) => (keysWritten.push(key), inner.incr(key)),
    set: (key, ...rest) => (keysWritten.push(key), inner.set(key, ...rest)),
    sadd: (key, member) => (keysWritten.push(key), inner.sadd(key, member)),
  };
  setStoreForTests(store);
});
afterEach(() => {
  setStoreForTests(undefined);
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function post(handler: (r: Request) => Promise<Response>, body: object, headers: Record<string, string> = {}) {
  return handler(
    new Request("https://site.example/api/x", {
      method: "POST",
      headers: { "content-type": "application/json", host: "site.example", "x-real-ip": "203.0.113.7", ...headers },
      body: JSON.stringify(body),
    }),
  );
}
const login = (password: string, headers?: Record<string, string>) => post(loginPOST, { password }, headers);
const signedInCookie = async () => (await login(PASSWORD)).headers.get("set-cookie")!.split(";")[0];
const total = async (name: string) => Number((await store.get(`production:metric:${name}:total`)) ?? 0);
const settle = () => new Promise((r) => setTimeout(r, 20)); // counts run after the answer

describe("password", () => {
  it("the right one sets an HttpOnly, Secure, SameSite=Strict cookie for 8 hours", async () => {
    const res = await login(PASSWORD);
    expect(await res.json()).toEqual({ ok: true });
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Max-Age=28800");
    expect(cookie).not.toContain(PASSWORD);
    expect(isSignedIn(cookie.split(";")[0].slice(ADMIN_COOKIE.length + 1))).toBe(true);
  });

  it("a wrong one: 401, no cookie", async () => {
    for (const wrong of ["nope", "", `${PASSWORD} `, PASSWORD.toUpperCase()]) {
      await store.del((await store.scan("0", "production:admin:tries:*")).keys[0] ?? "");
      const res = await login(wrong);
      expect(res.status).toBe(401);
      expect(res.headers.get("set-cookie")).toBeNull();
    }
  });

  it("the session ends after 8 hours, can't be changed, and ends when the password changes", async () => {
    const answer = await signIn(PASSWORD, "ip", clock);
    if (answer.result !== "ok") throw new Error("not signed in");
    const { token } = answer;
    expect(isSignedIn(token, clock + SESSION_SECONDS * 1000 - 1)).toBe(true);
    expect(isSignedIn(token, clock + SESSION_SECONDS * 1000)).toBe(false);
    const [ends, signature] = token.split(".");
    for (const fake of [undefined, "", "x", ends, `${ends}.`, `${Number(ends) + 1}.${signature}`, `${ends}.${"0".repeat(64)}`, `${token}.x`]) {
      expect(isSignedIn(fake, clock)).toBe(false);
    }
    vi.stubEnv("ADMIN_PASSWORD", "another-password");
    expect(isSignedIn(token, clock)).toBe(false);
  });

  it("no ADMIN_PASSWORD: nobody gets in, not even with an empty password", async () => {
    const cookie = (await signedInCookie()).slice(ADMIN_COOKIE.length + 1);
    for (const missing of ["", "   "]) {
      vi.stubEnv("ADMIN_PASSWORD", missing);
      const res = await login(missing);
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ ok: false, error: "not_configured" });
      expect(isSignedIn(cookie)).toBe(false);
    }
  });

  it("another website can't try passwords", async () => {
    const res = await login(PASSWORD, { origin: "https://evil.example", "sec-fetch-site": "cross-site" });
    expect(res.status).toBe(400);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("search engines are told not to list the page", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

describe("lockout", () => {
  it("5 wrong tries, then even the right password waits 15 minutes", async () => {
    for (let i = 0; i < 5; i++) expect((await login("nope")).status).toBe(401);
    expect((await login("nope")).status).toBe(429);
    const locked = await login(PASSWORD);
    expect(locked.status).toBe(429);
    expect(locked.headers.get("set-cookie")).toBeNull();
    clock += LOCK_SECONDS * 1000 - 1;
    expect((await login(PASSWORD)).status).toBe(429); // tries while locked don't make it longer or shorter
    clock += 1;
    expect((await login(PASSWORD)).status).toBe(200);
  });

  it("10 tries at the same moment: only 5 are checked", async () => {
    const answers = await Promise.all(Array.from({ length: 10 }, () => login("nope")));
    expect(answers.filter((r) => r.status === 401)).toHaveLength(5);
    expect(answers.filter((r) => r.status === 429)).toHaveLength(5);
  });

  it("each IP has its own count, and signing in clears it", async () => {
    for (let i = 0; i < 6; i++) await login("nope");
    expect((await login(PASSWORD, { "x-real-ip": "203.0.113.8" })).status).toBe(200);
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 4; i++) await login("nope", { "x-real-ip": "203.0.113.9" });
      expect((await login(PASSWORD, { "x-real-ip": "203.0.113.9" })).status).toBe(200);
    }
  });

  it("the IP itself is never stored", async () => {
    await login("nope");
    expect(keysWritten.length).toBeGreaterThan(0);
    expect(keysWritten.join(" ")).not.toContain("203.0.113.7");
  });

  it("database down: nobody gets in (tries can't be counted)", async () => {
    setStoreForTests(null);
    expect((await login(PASSWORD)).status).toBe(503);
    setStoreForTests({ ...store, incr: () => Promise.reject(new Error("down")) });
    expect((await login(PASSWORD)).status).toBe(503);
  });
});

describe("reading the numbers", () => {
  // Every command that changes something fails the test.
  const readOnly = (inner: Store) => {
    const calls: string[] = [];
    const guarded = new Proxy(inner, {
      get(target, name: keyof Store) {
        if (!["get", "mget", "scan", "sismember"].includes(name)) throw new Error(`not read-only: ${name}`);
        return (...args: unknown[]) => {
          calls.push(JSON.stringify(args));
          return (target[name] as (...a: unknown[]) => unknown)(...args);
        };
      },
    });
    return { guarded, calls };
  };
  const feedback = (env: string, id: string, value: object | string) =>
    store.set(`${env}:feedback:${id}`, typeof value === "string" ? value : JSON.stringify(value), 1000);

  it("only reads, and only the chosen environment", async () => {
    await countEvent("downloads");
    await feedback("production", "1", { rating: 5, date: "2026-12-20", source: "own" });
    await feedback("preview", "2", { rating: 1, date: "2026-12-21", source: "own" });
    const { guarded, calls } = readOnly(store);
    const live = await readDashboard(guarded, "production", "all", clock);
    expect(live.totals.downloads).toBe(1);
    expect(live.feedback.map((f) => f.rating)).toEqual([5]);
    expect(calls.join(" ")).not.toMatch(/preview:|development:/);
    const preview = await readDashboard(guarded, "preview", "all", clock);
    expect(preview.totals.downloads).toBe(0);
    expect(preview.feedback.map((f) => f.rating)).toEqual([1]);
  });

  it("production by default, also for a made-up environment", () => {
    for (const value of [undefined, "", "prod", "*", ["preview"]]) expect(environmentFrom(value)).toBe("production");
    expect(environmentFrom("preview")).toBe("preview");
  });

  it("since launch by default, also for a made-up range", () => {
    for (const value of [undefined, "", "7d", ["all"]]) expect(rangeFrom(value)).toBe("launch");
    expect(rangeFrom("14d")).toBe("14d");
    expect(rangeFrom("all")).toBe("all");
  });

  it("the dates: launch day first, today (India time) last", () => {
    const at = (time: string) => Date.parse(time);
    expect(rangeDates("launch", at("2026-12-25T06:00:00Z"))).toEqual(["2026-12-23", "2026-12-24", "2026-12-25"]);
    // 20:00 in London is already the next day in India
    expect(rangeDates("launch", at("2026-12-25T20:00:00Z")).at(-1)).toBe("2026-12-26");
    expect(rangeDates("all", at("2026-12-25T06:00:00Z"))[0]).toBe("2026-12-18");
    expect(rangeDates("14d", at("2027-01-05T06:00:00Z"))[0]).toBe("2026-12-23");
    expect(rangeDates("launch", at("2026-12-20T06:00:00Z"))).toEqual(["2026-12-20"]);
    expect(rangeDates("all", at("2029-01-01T06:00:00Z"))).toHaveLength(400);
  });

  it("since launch: only days from 23 Dec on count, feedback too; all time has everything", async () => {
    const now = Date.parse("2026-12-25T06:00:00Z");
    for (const date of ["2026-12-22", "2026-12-23", "2026-12-25"]) {
      const time = Date.parse(`${date}T06:00:00Z`);
      await countEvent("downloads", { now: time });
      await countEvent("sample_downloads", { now: time });
      await feedback("production", date, { rating: 4, date, source: "own" });
    }
    await store.set("production:metric:devices_total", "9", 1000);
    const launch = await readDashboard(store, "production", "launch", now);
    expect(launch.days.map((d) => d.counts.downloads)).toEqual([1, 0, 1]);
    expect([launch.totals.downloads, launch.totals.sample_downloads, launch.devicesTotal]).toEqual([2, 2, 9]);
    expect(launch.feedback.map((f) => f.date)).toEqual(["2026-12-25", "2026-12-23"]);
    expect(launch.olderFeedback).toBe(1);
    const all = await readDashboard(store, "production", "all", now);
    expect([all.totals.downloads, all.totals.sample_downloads, all.devicesTotal]).toEqual([3, 3, 9]);
    expect([all.feedback.length, all.olderFeedback]).toEqual([3, 0]);
  });

  it("14 days, today last; older days count only in all time", async () => {
    const day = 24 * 3600 * 1000;
    await countEvent("checks_started", { now: clock });
    await countEvent("checks_started", { now: clock - 13 * day });
    await countEvent("checks_started", { now: clock - 14 * day });
    const { days, totals } = await readDashboard(store, "production", "14d", clock);
    expect(days).toHaveLength(14);
    expect(days[13].date).toBe(todayIST(clock));
    expect(days.map((d) => d.counts.checks_started)).toEqual([1, ...Array(12).fill(0), 1]);
    expect(totals.checks_started).toBe(2);
    expect((await readDashboard(store, "production", "all", clock)).totals.checks_started).toBe(3);
  });

  it("feedback: newest first, over several pages, broken records skipped", async () => {
    await feedback("production", "a", { rating: 2, date: "2026-12-01", source: "sample" });
    await feedback("production", "b", { rating: 4, date: "2026-12-22", source: "own", comment: "Nice", email: "me@example.com" });
    await feedback("production", "c", "{broken");
    await feedback("production", "d", { rating: "5", date: 3 });
    // Two pages, with one key given twice (Redis may do that)
    const all = (await store.scan("0", "production:feedback:*")).keys;
    const paged = { ...store, scan: async (cursor: string) => (cursor === "0" ? { cursor: "7", keys: all.slice(0, 3) } : { cursor: "0", keys: all.slice(2) }) };
    expect((await readDashboard(paged, "production", "all", clock)).feedback).toEqual([
      { rating: 4, date: "2026-12-22", source: "own", comment: "Nice", email: "me@example.com" },
      { rating: 2, date: "2026-12-01", source: "sample" },
    ]);
  });

  it("percentages", () => {
    expect(percent(24, 80)).toBe("30%");
    expect(percent(3, 0)).toBe("–");
  });

  it("the funnel works with only zeros and with more downloads than checks", () => {
    const draw = (values: number[]) =>
      renderToStaticMarkup(createElement(Funnel, { stages: values.map((value, i) => ({ title: `Step ${i}`, value, notes: [] })) }));
    expect(draw([0, 0, 0])).not.toMatch(/NaN|Infinity/);
    expect(draw([2, 1, 4])).toMatch(/width:50%.*width:25%.*width:100%/);
  });

  it("a visitor's comment is shown as text, never as HTML", async () => {
    await feedback("production", "x", { rating: 1, date: "2026-12-20", source: "own", comment: "<img src=x onerror=alert(1)>" });
    const data = await readDashboard(store, "production", "all", clock);
    const html = renderToStaticMarkup(createElement(AdminDashboard, { env: "production", range: "all", data, excluded: true, thisSite: "production" }));
    expect(html).toContain("&lt;img src=x");
    expect(html).not.toContain("<img");
    expect(html).toContain("This browser is excluded");
  });
});

describe("exclude this browser", () => {
  const exclude = (cookie: string, excluded = true) => post(excludePOST, { excluded }, { cookie });

  it("only when signed in", async () => {
    for (const cookie of ["", `rev_did=${DEVICE}`, `${ADMIN_COOKIE}=123.abc; rev_did=${DEVICE}`]) {
      expect((await exclude(cookie)).status).toBe(401);
    }
    expect(await store.sismember("production:admin:excluded", DEVICE)).toBe(false);
  });

  it("not from another website", async () => {
    const res = await post(excludePOST, { excluded: true }, { cookie: `${await signedInCookie()}; rev_did=${DEVICE}`, origin: "https://evil.example" });
    expect(res.status).toBe(400);
  });

  it("from then on nothing is counted for it; past counts and other browsers are unchanged", async () => {
    const events = async (device: string) => {
      const headers = { cookie: `rev_did=${device}` };
      await post(eventPOST, { event: "downloads", checkId: LIVE_CHECK }, headers);
      await post(eventPOST, { event: "gap_filled_first", checkId: device === DEVICE ? LIVE_CHECK : LIVE_CHECK.replace(/1$/, "2") }, headers);
      await post(eventPOST, { event: "wrong_match", checkId: LIVE_CHECK }, headers);
      await post(eventPOST, { event: "downloads", checkId: DEMO_CHECK }, headers);
      await post(feedbackPOST, { rating: 5, checkId: LIVE_CHECK }, headers);
      await countEvent("checks_started", { device });
      await settle();
    };
    const names = ["downloads", "gap_filled_first", "wrong_match", "sample_downloads", "feedback_sent", "checks_started"];
    const totals = () => Promise.all(names.map(total));

    await events(DEVICE);
    expect(await totals()).toEqual([1, 1, 1, 1, 1, 1]);
    const res = await exclude(`${await signedInCookie()}; rev_did=${DEVICE}`);
    expect(await res.json()).toEqual({ ok: true });
    await events(DEVICE);
    expect(await totals()).toEqual([1, 1, 1, 1, 1, 1]);
    await events(OTHER);
    expect(await totals()).toEqual([2, 2, 2, 2, 2, 2]);
  });

  it("not in the browser counts either, but the free-check limit still applies", async () => {
    await exclude(`${await signedInCookie()}; rev_did=${DEVICE}`);
    for (let i = 0; i < 5; i++) expect((await startCheck(DEVICE, "live")).counted).toBe(true);
    await expect(startCheck(DEVICE, "live")).rejects.toMatchObject({ kind: "limit_device" });
    expect(await store.get("production:metric:devices_total")).toBeNull();
    await startCheck(OTHER, "live");
    expect(await store.get("production:metric:devices_total")).toBe("1");
  });

  it("count again: new events count, the ones from while it was excluded don't come back", async () => {
    const cookie = `${await signedInCookie()}; rev_did=${DEVICE}`;
    await exclude(cookie);
    await exclude(`${await signedInCookie()}; rev_did=${OTHER}`);
    await countEvent("downloads", { device: DEVICE });
    expect(await total("downloads")).toBe(0);
    expect(await (await exclude(cookie, false)).json()).toEqual({ ok: true });
    await countEvent("downloads", { device: DEVICE });
    expect(await total("downloads")).toBe(1);
    await countEvent("downloads", { device: OTHER }); // the other excluded browser stays excluded
    expect(await total("downloads")).toBe(1);
  });

  it("count again: only when signed in", async () => {
    await exclude(`${await signedInCookie()}; rev_did=${DEVICE}`);
    expect((await exclude(`rev_did=${DEVICE}`, false)).status).toBe(401);
    expect(await store.sismember("production:admin:excluded", DEVICE)).toBe(true);
  });

  it("the button fits the state", async () => {
    const data = await readDashboard(store, "production", "launch", clock);
    const page = (excluded: boolean) =>
      renderToStaticMarkup(createElement(AdminDashboard, { env: "production", range: "launch", data, excluded, thisSite: "production" }));
    expect(page(true)).toContain("Count this browser again");
    expect(page(true)).not.toContain("Exclude this browser");
    expect(page(false)).toContain("Exclude this browser");
    expect(page(false)).not.toContain("Count this browser again");
  });

  it("a browser without an ID gets one, and that one is excluded", async () => {
    const res = await exclude(await signedInCookie());
    const id = res.headers.get("set-cookie")!.match(/rev_did=([0-9a-f-]{36})/)![1];
    expect(await store.sismember("production:admin:excluded", id)).toBe(true);
  });

  it("database down: says so, never pretends", async () => {
    const cookie = `${await signedInCookie()}; rev_did=${DEVICE}`;
    setStoreForTests(null);
    expect((await exclude(cookie)).status).toBe(503);
    expect((await exclude(cookie, false)).status).toBe(503);
  });
});
