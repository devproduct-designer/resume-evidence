// SERVER ONLY. Anonymous counts in Redis: an event name, a date and a number.
// Never text, never a browser ID, never an IP.
import { after } from "next/server";
import { todayIST } from "./checks";
import { isExcluded } from "./excluded";
import { getStore, withTimeout } from "./store";

/*
  The events (Dev, 18 Dec):
  - checks_started    a live check started (stage 1, after the limit check)
  - gap_filled_first  the first line added in a check ("Looks right ✓"), once per check
  - downloads         a PDF downloaded
  - feedback_sent     feedback saved (own input only)
  - wrong_match       "Not a match?" on a Shown card
  Demo checks (the sample) are never counted in these (design rule 12).
  The sample has its OWN counts, never mixed with the real ones (Dev, 19 Dec):
  - sample_checks_started  a check with the sample job post + sample resume
  - sample_downloads       a PDF downloaded from a sample check
*/
export const METRIC_EVENTS = [
  "checks_started",
  "gap_filled_first",
  "downloads",
  "feedback_sent",
  "wrong_match",
  "sample_checks_started",
  "sample_downloads",
] as const;
export type MetricEvent = (typeof METRIC_EVENTS)[number];

const DAILY_TTL = 400 * 24 * 3600; // a day's count deletes itself after 400 days; totals stay
const ONCE_TTL = 48 * 3600; // "already counted for this check" marker

function key(...parts: string[]): string {
  return [process.env.VERCEL_ENV || "development", "metric", ...parts].join(":");
}

// A live check's ID ("l_" + random UUID). Demo IDs ("d_…") and anything else: not counted.
const LIVE_CHECK = /^l_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isLiveCheck(checkId: unknown): checkId is string {
  return typeof checkId === "string" && LIVE_CHECK.test(checkId);
}
// A demo check's ID ("d_" + random UUID): the sample.
const DEMO_CHECK = /^d_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isDemoCheck(checkId: unknown): checkId is string {
  return typeof checkId === "string" && DEMO_CHECK.test(checkId);
}

/*
  +1 on {env}:metric:{event}:{date} (India date, 400 days) and on {env}:metric:{event}:total.
  "once": count this event only the first time for this check (gap_filled_first).
  "device": the browser's random ID, only to skip browsers excluded on /admin (never saved here).
  Any Redis problem: skip silently. Counting must never break or slow the flow.
*/
export async function countEvent(event: MetricEvent, opts: { once?: string; device?: string; now?: number } = {}) {
  try {
    const store = getStore();
    if (!store) return;
    if (opts.device && (await isExcluded(store, opts.device))) return; // Dev's own browser
    if (opts.once) {
      const first = await withTimeout(store.set(key("once", event, opts.once), "1", ONCE_TTL, true));
      if (!first) return; // already counted for this check
    }
    const dayKey = key(event, todayIST(opts.now));
    await withTimeout(store.incr(dayKey));
    await withTimeout(store.expire(dayKey, DAILY_TTL));
    await withTimeout(store.incr(key(event, "total")));
  } catch {
    // skip silently
  }
}

/*
  Count AFTER the answer has gone to the browser (Next.js after()), so the
  person never waits for it. Outside a request (tests, scripts) it runs at once
  and the returned promise can be awaited.
*/
export function countLater(event: MetricEvent, opts: { once?: string; device?: string } = {}): Promise<void> | undefined {
  try {
    after(() => countEvent(event, opts));
    return undefined;
  } catch {
    return countEvent(event, opts);
  }
}
