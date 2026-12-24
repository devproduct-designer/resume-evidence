import type { Day } from "@/lib/admin/data";
import type { MetricEvent } from "@/lib/ai/metrics";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2026-12-09" → "9 Dec"
export function shortDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${day} ${MONTHS[month - 1] ?? ""}`;
}

// A round number at or above the highest bar: 1, 2, 5, 10, 20, 50, 100…
export function roundTop(max: number): number {
  let unit = 1;
  while (true) {
    for (const step of [1, 2, 5]) if (step * unit >= max) return step * unit;
    unit *= 10;
  }
}

/*
  One small bar chart: one count, one bar per day. The three charts on the page
  share the same "top", so their bars can be compared.
  The exact numbers are in the table under the charts (screen readers use that).
*/
export default function DailyChart({ title, event, days, top }: { title: string; event: MetricEvent; days: Day[]; top: number }) {
  const sum = days.reduce((total, day) => total + day.counts[event], 0);
  return (
    <figure>
      <figcaption className="flex items-baseline justify-between gap-4 text-sm">
        <span className="text-primary">{title}</span>
        <span className="text-secondary">{sum} in 14 days</span>
      </figcaption>
      <div aria-hidden="true" className="mt-3 grid grid-cols-[auto_1fr] gap-x-2 text-xs text-secondary">
        <div className="flex h-24 flex-col justify-between text-right leading-none tabular-nums">
          <span className="-translate-y-1/2">{top}</span>
          <span className="translate-y-1/2">0</span>
        </div>
        <div className="flex h-24 items-stretch gap-0.5 border-y border-default">
          {days.map((day, i) => {
            const value = day.counts[event];
            return (
              // The whole column reacts to the pointer, not only the bar
              <div key={day.date} className="group relative flex flex-1 items-end justify-center hover:bg-subtle">
                {value > 0 && (
                  <div className="w-full max-w-6 rounded-t-sm bg-action" style={{ height: `max(2px, ${(value / top) * 100}%)` }} />
                )}
                <span
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg border border-default bg-surface px-2 py-1 text-primary shadow-sm group-hover:block ${
                    i < 3 ? "left-0" : i > days.length - 4 ? "right-0" : ""
                  }`}
                >
                  {shortDate(day.date)}: {value}
                </span>
              </div>
            );
          })}
        </div>
        <div className="col-start-2 mt-2 flex justify-between">
          <span>{shortDate(days[0].date)}</span>
          <span>{shortDate(days[days.length - 1].date)}</span>
        </div>
      </div>
    </figure>
  );
}
