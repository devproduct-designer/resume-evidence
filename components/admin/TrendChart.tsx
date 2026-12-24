"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { longDate, shortDate } from "./format";

export type Series = { key: string; title: string; color: string };
type Point = { date: string } & Record<string, number | string | null>;
type Props = { points: Point[]; series: Series[]; launch: string };

// One straight line per count, one point per day. Nothing is smoothed; a day that wasn't counted is a gap.
export default function TrendChart({ points, series, launch }: Props) {
  const [hidden, setHidden] = useState<string[]>([]);
  const shown = series.filter(({ key }) => !hidden.includes(key));
  const launchAt = points.findIndex((point) => point.date === launch); // -1: the launch day isn't in these dates
  const config = Object.fromEntries(series.map(({ key, title, color }) => [key, { label: title, color }]));

  return (
    <div className="flex flex-1 flex-col">
      <div role="group" aria-label="Lines to show" className="flex flex-wrap gap-x-2 gap-y-3">
        {series.map(({ key, title, color }) => {
          const on = !hidden.includes(key);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => setHidden(on ? [...hidden, key] : hidden.filter((name) => name !== key))}
              className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm ${on ? "border-border bg-card text-foreground hover:bg-accent" : "border-dashed border-border text-muted-foreground line-through hover:text-foreground"}`}
            >
              <span aria-hidden="true" className="flex size-4 items-center justify-center rounded-sm border" style={{ background: on ? color : "transparent", borderColor: color }}>
                {on && <Check className="size-3 text-white" strokeWidth={3} />}
              </span>
              {title}
            </button>
          );
        })}
      </div>
      {shown.length === 0 ? (
        <p className="mt-4 flex h-72 items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground">Choose a line to show</p>
      ) : (
        <ChartContainer config={config} className="mt-4 aspect-auto h-72 w-full shrink-0 overflow-hidden">
          {/* top margin: room for the "Launch" label. Arrow keys move through the days. */}
          <LineChart data={points} margin={{ top: 28, right: 12, bottom: 0, left: 0 }} title="Checks, first gaps and downloads per day">
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} padding={{ left: 12, right: 12 }} />
            <YAxis width={36} allowDecimals={false} tickLine={false} axisLine={false} domain={[0, "auto"]} />
            <ChartTooltip
              isAnimationActive={false}
              content={<ChartTooltipContent className="border-border bg-card" labelFormatter={(_, items) => longDate(String(items[0]?.payload?.date ?? ""))} />}
            />
            {launchAt >= 0 && (
              <ReferenceLine
                x={launch}
                stroke="var(--color-foreground)"
                strokeDasharray="4 4"
                label={<LaunchLabel text={`Launch · ${shortDate(launch)}`} left={launchAt > points.length / 2} />}
              />
            )}
            {shown.map(({ key }) => (
              <Line
                key={key}
                dataKey={key}
                type="linear"
                stroke={`var(--color-${key})`}
                strokeWidth={2}
                // Dots only while there's room for them
                dot={points.length <= 14 ? { r: 3, fill: `var(--color-${key})`, strokeWidth: 0 } : false}
                activeDot={{ r: 5, stroke: "var(--color-card)", strokeWidth: 2 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ChartContainer>
      )}
    </div>
  );
}

// Above the line. Near the right edge the text goes to the left of the line, so it's never cut.
function LaunchLabel({ text, left, viewBox }: { text: string; left: boolean; viewBox?: { x?: number; y?: number } }) {
  return (
    <text x={viewBox?.x ?? 0} y={(viewBox?.y ?? 0) - 10} textAnchor={left ? "end" : "start"} className="fill-foreground text-xs font-medium">
      {text}
    </text>
  );
}
