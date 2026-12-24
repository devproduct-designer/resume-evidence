const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2026-12-09" → "9 Dec"
export function shortDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${day} ${MONTHS[month - 1] ?? ""}`;
}

// 12345 → "12,345"
export const number = (value: number) => value.toLocaleString("en-IN");
