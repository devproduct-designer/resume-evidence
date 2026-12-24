"use client";

import { Pie, PieChart } from "recharts";
import { ChartContainer } from "@/components/ui/chart";

// The ring. The same numbers are in the text next to it, so screen readers skip the drawing.
export default function ReturningRing({ total, returning, label }: { total: number; returning: number; label: string }) {
  const data = [
    { name: "back", value: returning, fill: "var(--color-chart-downloads)" },
    { name: "once", value: Math.max(0, total - returning), fill: "color-mix(in srgb, var(--color-border), transparent 40%)" },
  ];
  return (
    <div aria-hidden="true" className="relative size-44 shrink-0">
      <ChartContainer config={{}} className="aspect-square size-44">
        <PieChart accessibilityLayer={false}>
          <Pie data={data} dataKey="value" innerRadius={66} outerRadius={84} startAngle={90} endAngle={-270} stroke="var(--color-card)" strokeWidth={2} isAnimationActive={false} />
        </PieChart>
      </ChartContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-medium leading-8 tabular-nums text-foreground">{label}</span>
        <span className="text-xs leading-4 text-muted-foreground">came back</span>
      </div>
    </div>
  );
}
