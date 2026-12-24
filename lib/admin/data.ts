// SERVER ONLY. The numbers and feedback for /admin. READ ONLY: it gets a store
// with just the reading commands, so it can't change or delete anything.
// Call it only after isSignedIn().
import { z } from "zod";
import { todayIST } from "@/lib/ai/checks";
import { METRIC_EVENTS, type MetricEvent } from "@/lib/ai/metrics";
import { withTimeout, type Store } from "@/lib/ai/store";

export type ReadStore = Pick<Store, "mget" | "scan">;

export const ENVIRONMENTS = ["production", "preview", "development"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];
// Anything unknown → production.
export function environmentFrom(value: unknown): Environment {
  return ENVIRONMENTS.find((env) => env === value) ?? "production";
}

// The date filter. "launch" is the default.
export const LAUNCH_DATE = "2026-12-23";
const COUNTING_START = "2026-12-18"; // the first day anything was counted
const KEPT_DAYS = 400; // a day's count deletes itself after 400 days (DAILY_TTL in lib/ai/metrics.ts)
export const RANGES = ["launch", "14d", "all"] as const;
export type Range = (typeof RANGES)[number];
// Anything unknown → since launch.
export function rangeFrom(value: unknown): Range {
  return RANGES.find((range) => range === value) ?? "launch";
}

const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 24 * 3600 * 1000).toISOString().slice(0, 10);

// Every India date in the range, oldest first, today last. Always at least today.
export function rangeDates(range: Range, now = Date.now()): string[] {
  const today = todayIST(now);
  const start = range === "14d" ? addDays(today, -13) : range === "launch" ? LAUNCH_DATE : COUNTING_START;
  const dates = [today];
  while (dates[0] > start && dates.length < KEPT_DAYS) dates.unshift(addDays(dates[0], -1));
  return dates;
}

const MGET_SIZE = 100; // feedback read per request
const NUMBERS_SIZE = 1000; // counts read per request

export type Counts = Record<MetricEvent, number>;
export type Day = { date: string; counts: Counts };
const SavedFeedback = z.object({
  rating: z.number(),
  date: z.string(),
  source: z.enum(["sample", "own"]),
  comment: z.string().optional(),
  email: z.string().optional(),
});
export type FeedbackItem = z.infer<typeof SavedFeedback>;
export type DashboardData = {
  totals: Counts; // in the chosen range
  days: Day[]; // the chosen range, oldest first, today last
  feedback: FeedbackItem[]; // in the chosen range, newest day first
  olderFeedback: number; // saved before the chosen range
  devicesTotal: number; // always all time: Redis has no number per day for browsers
  devicesReturning: number; // always all time
};

const toNumber = (value: string | null) => Number(value ?? 0) || 0;

export async function readDashboard(store: ReadStore, env: Environment, range: Range, now = Date.now()): Promise<DashboardData> {
  const dates = rangeDates(range, now);
  const [numbers, saved] = await Promise.all([readNumbers(store, env, range, dates), readFeedback(store, env)]);
  const feedback = range === "all" ? saved : saved.filter((item) => item.date >= dates[0]);
  return { ...numbers, feedback, olderFeedback: saved.length - feedback.length };
}

async function readNumbers(store: ReadStore, env: Environment, range: Range, dates: string[]) {
  const columns = ["total", ...dates];
  const keys = [
    `${env}:metric:devices_total`,
    `${env}:metric:devices_returning`,
    ...columns.flatMap((column) => METRIC_EVENTS.map((event) => `${env}:metric:${event}:${column}`)),
  ];
  const parts: string[][] = [];
  for (let i = 0; i < keys.length; i += NUMBERS_SIZE) parts.push(keys.slice(i, i + NUMBERS_SIZE));
  const values = (await Promise.all(parts.map((part) => withTimeout(store.mget(part))))).flat();
  const byKey = new Map(keys.map((key, i) => [key, toNumber(values[i])]));
  const counts = (column: string) =>
    Object.fromEntries(METRIC_EVENTS.map((event) => [event, byKey.get(`${env}:metric:${event}:${column}`) ?? 0])) as Counts;
  const days = dates.map((date) => ({ date, counts: counts(date) }));
  // All time: the saved total. Otherwise: the days in the range added up.
  const sum = (event: MetricEvent) => days.reduce((total, day) => total + day.counts[event], 0);
  return {
    totals: range === "all" ? counts("total") : (Object.fromEntries(METRIC_EVENTS.map((event) => [event, sum(event)])) as Counts),
    devicesTotal: byKey.get(keys[0]) ?? 0,
    devicesReturning: byKey.get(keys[1]) ?? 0,
    days,
  };
}

async function readFeedback(store: ReadStore, env: Environment): Promise<FeedbackItem[]> {
  // Redis hands the matching keys out in pages; "0" means the end. A key can come twice: the Set drops it.
  const found = new Set<string>();
  let cursor = "0";
  do {
    const page = await withTimeout(store.scan(cursor, `${env}:feedback:*`));
    page.keys.forEach((key) => found.add(key));
    cursor = page.cursor;
  } while (cursor !== "0");

  const keys = [...found];
  const items: FeedbackItem[] = [];
  for (let i = 0; i < keys.length; i += MGET_SIZE) {
    const values = await withTimeout(store.mget(keys.slice(i, i + MGET_SIZE)));
    for (const value of values) {
      const item = parseFeedback(value);
      if (item) items.push(item);
    }
  }
  // Only the date is saved, not the time, so the order within one day is by chance.
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

function parseFeedback(value: string | null): FeedbackItem | null {
  if (!value) return null;
  try {
    return SavedFeedback.safeParse(JSON.parse(value)).data ?? null;
  } catch {
    return null;
  }
}

// 24 of 80 → "30%". Nothing to divide by → "–".
export function percent(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";
}
