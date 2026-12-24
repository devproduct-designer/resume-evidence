// The date ranges of /admin. Dates are India dates ("2026-12-23"), so they sort and compare as text.
import { todayIST } from "@/lib/ai/checks";

export const LAUNCH_DATE = "2026-12-23";
export const COUNTING_START = "2026-12-18"; // the first day anything was counted
export const KEPT_DAYS = 400; // a day's count deletes itself after 400 days (DAILY_TTL in lib/ai/metrics.ts)

export const RANGES = ["launch", "7d", "30d", "all"] as const;
export type Range = (typeof RANGES)[number];
// Anything unknown → since launch.
export function rangeFrom(value: unknown): Range {
  return RANGES.find((range) => range === value) ?? "launch";
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 24 * 3600 * 1000).toISOString().slice(0, 10);
}

// `length` dates, oldest first, ending on `last`.
const datesUpTo = (last: string, length: number) => Array.from({ length }, (_, i) => addDays(last, i - length + 1));
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / (24 * 3600 * 1000));

// Every date in the range, oldest first, today last. Always at least today.
export function rangeDates(range: Range, now = Date.now()): string[] {
  const today = todayIST(now);
  if (range === "7d") return datesUpTo(today, 7);
  if (range === "30d") return datesUpTo(today, 30);
  const length = daysBetween(range === "launch" ? LAUNCH_DATE : COUNTING_START, today) + 1;
  return datesUpTo(today, Math.min(KEPT_DAYS, Math.max(1, length)));
}

// Was this day counted, and is its number still kept?
export function measured(date: string, now = Date.now()): boolean {
  return date >= COUNTING_START && date > addDays(todayIST(now), -KEPT_DAYS);
}

/*
  The period before: the same number of days, right before the range.
  null when there is none (all time) or when part of it wasn't counted: 7 days
  against 2 counted days would look like growth that never happened.
*/
export function previousDates(range: Range, now = Date.now()): string[] | null {
  if (range === "all") return null;
  const dates = rangeDates(range, now);
  const before = datesUpTo(addDays(dates[0], -1), dates.length);
  return before.every((date) => measured(date, now)) ? before : null;
}
