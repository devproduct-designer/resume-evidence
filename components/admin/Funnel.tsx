import { number } from "./format";

export type Stage = { title: string; value: number; notes: string[] };

/*
  The funnel: a green block per step, as wide as its number, joined by a lighter
  shape that narrows (or widens) to the next one. The widest step fills the column.
*/
export default function Funnel({ stages }: { stages: Stage[] }) {
  const max = Math.max(1, ...stages.map((stage) => stage.value));
  // Anything above 0 stays visible
  const width = (value: number) => (value > 0 ? Math.max(3, (value / max) * 100) : 0);

  return (
    <ol>
      {stages.map(({ title, value, notes }, i) => {
        const next = stages[i + 1];
        const from = width(value);
        const to = next ? width(next.value) : 0;
        return (
          <li key={title} className="grid grid-cols-[2fr_3fr] gap-x-4">
            <div aria-hidden="true">
              {/* The grey line shows where the block would be when the number is 0 */}
              <div className="flex h-14 items-center justify-center">
                {from > 0 ? <div className="h-full rounded-sm bg-chart-1" style={{ width: `${from}%` }} /> : <div className="h-px w-full bg-border" />}
              </div>
              {next && (
                <div
                  className="h-10 bg-chart-1/20"
                  style={{ clipPath: `polygon(${50 - from / 2}% 0, ${50 + from / 2}% 0, ${50 + to / 2}% 100%, ${50 - to / 2}% 100%)` }}
                />
              )}
            </div>
            <div className="min-w-0 text-sm">
              <p className="text-muted-foreground">{title}</p>
              <p className="text-xl font-medium leading-7 text-foreground">{number(value)}</p>
              {notes.map((note) => (
                <p key={note} className="text-xs leading-4 text-muted-foreground">
                  {note}
                </p>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
