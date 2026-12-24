"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { longDate, shortDate } from "./format";
import type { Series } from "./TrendChart";

// Two bars per day. In greys, so it never looks like real usage.
export default function SampleChart({ points, series }: { points: ({ date: string } & Record<string, number | string | null>)[]; series: Series[] }) {
  return (
    <ChartContainer config={Object.fromEntries(series.map(({ key, title, color }) => [key, { label: title, color }]))} className="aspect-auto h-40 w-full overflow-hidden">
      <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2} title="Sample checks and downloads per day">
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
        <YAxis width={36} allowDecimals={false} tickLine={false} axisLine={false} tickCount={4} domain={[0, "auto"]} />
        <ChartTooltip
          isAnimationActive={false}
          content={<ChartTooltipContent className="border-border bg-card" labelFormatter={(_, items) => longDate(String(items[0]?.payload?.date ?? ""))} />}
        />
        {series.map(({ key }) => (
          <Bar key={key} dataKey={key} fill={`var(--color-${key})`} radius={[3, 3, 0, 0]} maxBarSize={20} isAnimationActive={false} />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
