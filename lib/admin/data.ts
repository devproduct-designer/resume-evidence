// SERVER ONLY. The numbers and feedback for /admin. READ ONLY: it gets a store
// with just the reading commands, so it can't change or delete anything.
// Call it only after isSignedIn().
import { z } from "zod";
import { METRIC_EVENTS, type MetricEvent } from "@/lib/ai/metrics";
import { withTimeout, type Store } from "@/lib/ai/store";
import { measured, previousDates, rangeDates, type Range } from "./ranges";

export type ReadStore = Pick<Store, "mget" | "scan">;

export const ENVIRONMENTS = ["production", "preview", "development"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];
// Anything unknown → production.
export function environmentFrom(value: unknown): Environment {
  return ENVIRONMENTS.find((env) => env === value) ?? "production";
}

const MGET_SIZE = 100; // feedback read per request
const NUMBERS_SIZE = 1000; // counts read per request

export type Counts = Record<MetricEvent, number>;
// counts is null for a day that wasn't counted (before 18 Dec 2026, or deleted after 400 days)
export type Day = { date: string; counts: Counts | null };
const SavedFeedback = z.object({
  rating: z.number(),
  date: z.string(),
  source: z.enum(["sample", "own"]),
  comment: z.string().optional(),
  email: z.string().optional(),
});
export type FeedbackItem = z.infer<typeof SavedFeedback>;

export type Numbers = {
  totals: Counts; // in the chosen range
  days: Day[]; // the chosen range, oldest first, today last
  previous: { from: string; to: string; totals: Counts } | null; // the same number of days before it
  devicesTotal: number; // always all time: Redis has no number per day for browsers
  devicesReturning: number; // always all time
};
export type FeedbackList = {
  items: FeedbackItem[]; // in the chosen range, newest day first
  older: number; // saved before the chosen range
};

const toNumber = (value: string | null) => Number(value ?? 0) || 0;
const countsFrom = (read: (event: MetricEvent) => number) => Object.fromEntries(METRIC_EVENTS.map((event) => [event, read(event)])) as Counts;

export async function readNumbers(store: ReadStore, env: Environment, range: Range, now = Date.now()): Promise<Numbers> {
  const dates = rangeDates(range, now);
  const before = previousDates(range, now);
  const columns = ["total", ...[...(before ?? []), ...dates].filter((date) => measured(date, now))];
  const keys = [
    `${env}:metric:devices_total`,
    `${env}:metric:devices_returning`,
    ...columns.flatMap((column) => METRIC_EVENTS.map((event) => `${env}:metric:${event}:${column}`)),
  ];
  const parts: string[][] = [];
  for (let i = 0; i < keys.length; i += NUMBERS_SIZE) parts.push(keys.slice(i, i + NUMBERS_SIZE));
  const values = (await Promise.all(parts.map((part) => withTimeout(store.mget(part))))).flat();
  const byKey = new Map(keys.map((key, i) => [key, toNumber(values[i])]));

  const counts = (column: string) => countsFrom((event) => byKey.get(`${env}:metric:${event}:${column}`) ?? 0);
  const sum = (days: Day[]) => countsFrom((event) => days.reduce((total, day) => total + (day.counts?.[event] ?? 0), 0));
  const toDays = (list: string[]): Day[] => list.map((date) => ({ date, counts: measured(date, now) ? counts(date) : null }));
  const days = toDays(dates);
  return {
    // All time: the saved total. Otherwise: the days in the range added up.
    totals: range === "all" ? counts("total") : sum(days),
    days,
    previous: before && { from: before[0], to: before[before.length - 1], totals: sum(toDays(before)) },
    devicesTotal: byKey.get(keys[0]) ?? 0,
    devicesReturning: byKey.get(keys[1]) ?? 0,
  };
}

export async function readFeedback(store: ReadStore, env: Environment, range: Range, now = Date.now()): Promise<FeedbackList> {
  const saved = await readAllFeedback(store, env);
  const items = range === "all" ? saved : saved.filter((item) => item.date >= rangeDates(range, now)[0]);
  return { items, older: saved.length - items.length };
}

async function readAllFeedback(store: ReadStore, env: Environment): Promise<FeedbackItem[]> {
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
