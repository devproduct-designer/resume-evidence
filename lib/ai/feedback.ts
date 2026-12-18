// SERVER ONLY. Saves the S8 feedback in Redis.
// Saved: rating, comment (if given), email (if given), date, source (sample / own).
// NEVER saved with it: resume, job post, answers, the browser's ID, the check ID, an IP.
import { FEEDBACK_PER_DAY } from "@/lib/feedbackRules";
import { todayIST } from "./checks";
import { AiError } from "./run";
import { getStore, withTimeout } from "./store";

const FEEDBACK_TTL = 365 * 24 * 3600; // deleted after 1 year
const LIMIT_TTL = 48 * 3600;

export type FeedbackInput = { rating: number; comment?: string; email?: string; source: "sample" | "own" };
export type SavedFeedback = { rating: number; date: string; source: "sample" | "own"; comment?: string; email?: string };

function key(...parts: string[]): string {
  return [process.env.VERCEL_ENV || "development", ...parts].join(":");
}

/*
  - Max 3 per browser per day: {env}:lim:fb:{browser ID}:{date} (48h). Over → feedback_limit, nothing saved.
  - Saved as {env}:feedback:{random id}, deleted after 365 days. The random ID is
    new and links to nothing else.
  - NOT fail open: Redis down or slow → feedback_failed. Never pretend it was saved.
*/
export async function saveFeedback(deviceId: string, input: FeedbackInput, now = Date.now()): Promise<void> {
  const store = getStore();
  if (!store) {
    console.warn("FEEDBACK_DB_DOWN");
    throw new AiError("feedback_failed");
  }
  const date = todayIST(now);
  const limitKey = key("lim", "fb", deviceId, date);
  let counted = false;
  try {
    const n = await withTimeout(store.incr(limitKey));
    counted = true;
    await withTimeout(store.expire(limitKey, LIMIT_TTL));
    if (n > FEEDBACK_PER_DAY) {
      counted = false;
      await withTimeout(store.decr(limitKey));
      throw new AiError("feedback_limit");
    }
    // Only these fields. Empty comment / email are left out.
    const record: SavedFeedback = { rating: input.rating, date, source: input.source };
    if (input.comment) record.comment = input.comment;
    if (input.email) record.email = input.email;
    const saved = await withTimeout(store.set(key("feedback", crypto.randomUUID()), JSON.stringify(record), FEEDBACK_TTL));
    if (!saved) throw new Error("not saved");
  } catch (error) {
    if (error instanceof AiError) throw error;
    console.warn("FEEDBACK_DB_DOWN");
    // Not saved: give the day's try back (best effort), so it isn't used up.
    if (counted) await withTimeout(store.decr(limitKey)).catch(() => {});
    throw new AiError("feedback_failed");
  }
}
