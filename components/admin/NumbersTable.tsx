import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Day } from "@/lib/admin/data";
import { formatNumber } from "@/lib/admin/maths";
import type { MetricEvent } from "@/lib/ai/metrics";
import { longDate } from "./format";

type Props = { label: string; days: Day[]; columns: { event: MetricEvent; title: string }[] };

// The exact numbers behind a chart, newest day first. "—" = that day wasn't counted.
export default function NumbersTable({ label, days, columns }: Props) {
  return (
    <details className="mt-4">
      <summary className="w-fit cursor-pointer rounded-sm py-3 text-sm text-foreground underline underline-offset-4 sm:py-1">Show exact numbers</summary>
      {/* tabIndex: lets the keyboard scroll the table */}
      <div tabIndex={0} role="region" aria-label={label} className="mt-3 max-h-80 overflow-auto">
        <Table className="tabular-nums">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Date</TableHead>
              {columns.map(({ event, title }) => (
                <TableHead key={event} scope="col" className="text-right">
                  {title}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {[...days].reverse().map((day) => (
              <TableRow key={day.date}>
                <TableHead scope="row" className="font-normal">
                  {longDate(day.date)}
                </TableHead>
                {columns.map(({ event }) => (
                  <TableCell key={event} className="text-right">
                    {formatNumber(day.counts && day.counts[event])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
          <TableFooter className="border-border">
            <TableRow>
              <TableHead scope="row">Sum</TableHead>
              {columns.map(({ event }) => (
                <TableCell key={event} className="text-right">
                  {formatNumber(days.reduce((sum, day) => sum + (day.counts?.[event] ?? 0), 0))}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </details>
  );
}
