"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Day } from "@/lib/admin/data";
import type { MetricEvent } from "@/lib/ai/metrics";
import { number, shortDate } from "./format";

type Props = { days: Day[]; launch: string; metrics: { event: MetricEvent; title: string }[] };

// One bar per day for one count at a time (the buttons switch it), with a line where Proofline launched.
export default function DailyChart({ days, launch, metrics }: Props) {
  const [event, setEvent] = useState(metrics[0].event);
  const title = metrics.find((metric) => metric.event === event)?.title ?? "";
  const data = days.map((day) => ({ date: day.date, value: day.counts[event] }));
  const sum = data.reduce((total, day) => total + day.value, 0);
  const launchAt = data.findIndex((day) => day.date === launch); // -1: the launch day isn't in these dates

  return (
    <div>
      <div role="group" aria-label="Count to show" className="flex flex-wrap gap-x-2 gap-y-3">
        {metrics.map((metric) => (
          <Button
            key={metric.event}
            type="button"
            size="sm"
            variant={metric.event === event ? "default" : "outline"}
            aria-pressed={metric.event === event}
            onClick={() => setEvent(metric.event)}
          >
            {metric.title}
          </Button>
        ))}
      </div>
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {title}: <span className="font-medium text-foreground">{number(sum)}</span> in {days.length} {days.length === 1 ? "day" : "days"}
      </p>
      <ChartContainer config={{ value: { label: title, color: "var(--color-chart-1)" } }} className="mt-2 aspect-auto h-64 w-full">
        {/* top margin: room for the "Launch" label. Arrow keys move through the days. */}
        <BarChart data={data} margin={{ top: 28, right: 8, bottom: 0, left: 0 }} title={`${title} per day`}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
          <YAxis width={36} allowDecimals={false} tickLine={false} axisLine={false} domain={[0, "auto"]} />
          <ChartTooltip
            isAnimationActive={false}
            content={<ChartTooltipContent labelFormatter={(_, items) => shortDate(String(items[0]?.payload?.date ?? ""))} />}
          />
          <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
          {launchAt >= 0 && (
            <ReferenceLine
              x={launch}
              position="start"
              stroke="var(--color-foreground)"
              strokeDasharray="4 4"
              label={<LaunchLabel text={`Launch · ${shortDate(launch)}`} left={launchAt > data.length / 2} />}
            />
          )}
        </BarChart>
      </ChartContainer>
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
