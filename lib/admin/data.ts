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

export const CHART_DAYS = 14;
const MGET_SIZE = 100; // feedback read per request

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
  totals: Counts;
  devicesTotal: number;
  devicesReturning: number;
  days: Day[]; // oldest first, today last
  feedback: FeedbackItem[]; // newest day first
};

const toNumber = (value: string | null) => Number(value ?? 0) || 0;

export async function readDashboard(store: ReadStore, env: Environment, now = Date.now()): Promise<DashboardData> {
  const [numbers, feedback] = await Promise.all([readNumbers(store, env, now), readFeedback(store, env)]);
  return { ...numbers, feedback };
}

// Every number in one request.
async function readNumbers(store: ReadStore, env: Environment, now: number) {
  const dates = Array.from({ length: CHART_DAYS }, (_, i) => todayIST(now - (CHART_DAYS - 1 - i) * 24 * 3600 * 1000));
  const columns = ["total", ...dates];
  const keys = [
    `${env}:metric:devices_total`,
    `${env}:metric:devices_returning`,
    ...columns.flatMap((column) => METRIC_EVENTS.map((event) => `${env}:metric:${event}:${column}`)),
  ];
  const values = await withTimeout(store.mget(keys));
  const byKey = new Map(keys.map((key, i) => [key, toNumber(values[i])]));
  const counts = (column: string) =>
    Object.fromEntries(METRIC_EVENTS.map((event) => [event, byKey.get(`${env}:metric:${event}:${column}`) ?? 0])) as Counts;
  return {
    totals: counts("total"),
    devicesTotal: byKey.get(keys[0]) ?? 0,
    devicesReturning: byKey.get(keys[1]) ?? 0,
    days: dates.map((date) => ({ date, counts: counts(date) })),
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
