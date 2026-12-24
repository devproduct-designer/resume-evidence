const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parts = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month: MONTHS[month - 1] ?? "", day };
};

// "2026-12-09" → "9 Dec"
export function shortDate(date: string): string {
  const { day, month } = parts(date);
  return `${day} ${month}`;
}
// "2026-12-09" → "9 Dec 2026"
export const longDate = (date: string) => `${shortDate(date)} ${parts(date).year}`;

// "23–25 Dec", "26 Nov – 25 Dec", "20 Dec 2026 – 18 Jan 2027". withYear adds the year at the end.
export function dateRange(from: string, to: string, withYear = false): string {
  const a = parts(from);
  const b = parts(to);
  const end = withYear ? longDate(to) : shortDate(to);
  if (from === to) return end;
  if (a.year !== b.year) return `${longDate(from)} – ${longDate(to)}`;
  return a.month === b.month ? `${a.day}–${end}` : `${shortDate(from)} – ${end}`;
}

// The time in India: "10:42 am"
export function indiaTime(ms: number): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).format(ms);
}
