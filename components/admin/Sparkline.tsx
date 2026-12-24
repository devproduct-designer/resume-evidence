"use client";

import { Area, AreaChart, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";

/*
  The small line on a number card: one point per day in the chosen dates.
  Only the shape. The exact numbers are in the daily chart and its table,
  so screen readers skip this one. Each card has its own scale.
*/
export default function Sparkline({ values }: { values: number[] }) {
  const data = values.map((value) => ({ value }));
  return (
    // overflow-hidden: until the browser has measured the card, the chart is drawn at a guessed width
    <div aria-hidden="true" className="min-w-0 overflow-hidden">
      <ChartContainer config={{ value: { color: "var(--color-chart-1)" } }} className="aspect-auto h-10 w-full">
        {/* margin: room for the line and dot at the edges */}
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }} accessibilityLayer={false}>
          {/* At least 1 high, so a week of zeros is a flat line at the bottom */}
          <YAxis hide domain={[0, (max: number) => Math.max(1, max)]} />
          <Area
            dataKey="value"
            type="linear"
            stroke="var(--color-value)"
            strokeWidth={2}
            fill="var(--color-value)"
            fillOpacity={0.12}
            dot={values.length === 1 ? { r: 3, fill: "var(--color-value)", fillOpacity: 1 } : false}
            activeDot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}
