import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { change, MISSING } from "@/lib/admin/maths";
import CountUp from "./CountUp";
import Sparkline from "./Sparkline";

type Props = {
  title: string;
  help: string;
  color: string;
  value: number;
  values: (number | null)[]; // per day
  before: number | null; // the period before; null = nothing to compare with
  beforeLabel: string; // "vs 20–22 Dec", or why there is no comparison
};

export default function KpiCard({ title, help, color, value, values, before, beforeLabel }: Props) {
  return (
    <Card className="enter-panel h-full shadow-card gap-0 rounded-2xl py-4 sm:py-6">
      <CardContent className="flex flex-1 flex-col px-4 sm:px-6">
        <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
          <span aria-hidden="true" className="size-2 rounded-full" style={{ background: color }} />
          {title}
        </h3>
        <div className="mt-2 grid grid-cols-[1fr_1.4fr] items-end gap-4">
          <p className="text-[40px] font-medium leading-12 tracking-tight tabular-nums text-foreground">
            <CountUp value={value} />
          </p>
          <Sparkline values={values} color={color} />
        </div>
        <Compare now={value} before={before} label={beforeLabel} />
        <p className="mt-2 text-sm leading-5 text-muted-foreground">{help}</p>
      </CardContent>
    </Card>
  );
}

// An arrow, a word for screen readers and a number: the colour is never the only sign.
function Compare({ now, before, label }: { now: number; before: number | null; label: string }) {
  const result = change(now, before);
  const Arrow = result?.direction === "up" ? ArrowUp : result?.direction === "down" ? ArrowDown : Minus;
  const color = result?.direction === "up" ? "text-success-strong" : result?.direction === "down" ? "text-error-strong" : "text-foreground";
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-2 text-sm leading-5 text-muted-foreground">
      {result ? (
        <span className={`inline-flex items-center gap-1 font-medium ${color}`}>
          <Arrow aria-hidden="true" className="size-4" />
          {result.direction !== "same" && <span className="sr-only">{result.direction === "up" ? "Up" : "Down"}</span>}
          {result.text}
        </span>
      ) : (
        <span aria-hidden="true">{MISSING}</span>
      )}
      <span>{label}</span>
    </p>
  );
}
