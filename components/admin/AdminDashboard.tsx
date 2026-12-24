import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ENVIRONMENTS, LAUNCH_DATE, percent, RANGES, type DashboardData, type Environment, type FeedbackItem, type Range } from "@/lib/admin/data";
import type { MetricEvent } from "@/lib/ai/metrics";
import DailyChart from "./DailyChart";
import ExcludeBrowser from "./ExcludeBrowser";
import { number, shortDate } from "./format";
import Funnel from "./Funnel";
import Sparkline from "./Sparkline";

// Read-only: numbers and feedback, nothing to edit or delete. Look: shadcn/ui + Recharts in Proofline tokens (Dev, 25 Dec).
const ENV_NAMES: Record<Environment, string> = { production: "Production", preview: "Preview", development: "Development" };
const RANGE_NAMES: Record<Range, string> = { launch: `Since launch (${shortDate(LAUNCH_DATE)})`, "14d": "Last 14 days", all: "All time" };
const METRICS: { event: MetricEvent; title: string }[] = [
  { event: "checks_started", title: "Checks started" },
  { event: "gap_filled_first", title: "First gap filled" },
  { event: "downloads", title: "Downloads" },
  { event: "feedback_sent", title: "Feedback sent" },
  { event: "wrong_match", title: "Wrong matches" },
];

type Props = { env: Environment; range: Range; data: DashboardData; excluded: boolean; thisSite: Environment };

// The defaults (production, since launch) stay out of the address.
function address(env: Environment, range: Range) {
  const query = new URLSearchParams();
  if (env !== "production") query.set("env", env);
  if (range !== "launch") query.set("range", range);
  return query.size ? `/admin?${query}` : "/admin";
}

export default function AdminDashboard({ env, range, data, excluded, thisSite }: Props) {
  const { totals, days } = data;
  const firstDay = days[0].date;
  const lastDay = days[days.length - 1].date;
  const dates = firstDay === lastDay ? shortDate(lastDay) : `${shortDate(firstDay)} – ${shortDate(lastDay)}`;

  return (
    // min-w-0: the wide table scrolls inside its own box, never the page
    <div className="flex w-full min-w-0 max-w-[1120px] flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-foreground sm:text-[32px] sm:leading-10">Admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">Read-only. {dates}, India time.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Switch label="Dates" options={RANGES.map((name) => ({ name: RANGE_NAMES[name], href: address(env, name), on: name === range }))} />
          <Switch label="Which counts to show" options={ENVIRONMENTS.map((name) => ({ name: ENV_NAMES[name], href: address(name, range), on: name === env }))} />
        </div>
      </div>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {METRICS.map(({ event, title }) => (
          // 5 cards in 2 columns: the first one takes a full row
          <Card key={event} className="gap-3 py-4 first:col-span-2 lg:first:col-span-1">
            <CardHeader className="gap-1 px-4">
              <CardDescription>{title}</CardDescription>
              <CardTitle className="text-2xl font-medium leading-8">{number(totals[event])}</CardTitle>
            </CardHeader>
            <CardContent className="mt-auto px-3">
              <Sparkline values={days.map((day) => day.counts[event])} />
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Block title="Per day" note={dates} className="lg:col-span-2">
          <DailyChart days={days} launch={LAUNCH_DATE} metrics={METRICS} />
          <details className="mt-4">
            <summary className="w-fit cursor-pointer rounded-sm py-3 text-sm text-foreground underline sm:py-1">Show the numbers as a table</summary>
            {/* tabIndex: lets the keyboard scroll the table on a small screen */}
            <div tabIndex={0} role="region" aria-label="Counts per day" className="mt-3 max-h-96 overflow-auto">
              <Table className="tabular-nums">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Date</TableHead>
                    {METRICS.map(({ event, title }) => (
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
                        {shortDate(day.date)}
                      </TableHead>
                      {METRICS.map(({ event }) => (
                        <TableCell key={event} className="text-right">
                          {number(day.counts[event])}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </details>
        </Block>

        <Block title="Funnel" note={dates}>
          <Funnel
            stages={[
              { title: "Checks started", value: totals.checks_started, notes: [] },
              { title: "First gap filled", value: totals.gap_filled_first, notes: [`${percent(totals.gap_filled_first, totals.checks_started)} of checks`] },
              {
                title: "Downloads",
                value: totals.downloads,
                notes: [`${percent(totals.downloads, totals.checks_started)} of checks`, `${percent(totals.downloads, totals.gap_filled_first)} of first gaps`],
              },
            ]}
          />
          <p className="mt-6 text-xs leading-5 text-muted-foreground">
            Every download is counted, also a second one in the same check or one without a filled gap, so its share can go over 100%.
          </p>
        </Block>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Block title="Browsers" note="Always all time: there are no numbers per day for these.">
          <Pair items={[["Browsers", data.devicesTotal], ["Came back", data.devicesReturning]]} />
        </Block>
        <Block title="Sample usage" note={`${dates}. Never part of the counts above.`}>
          <Pair items={[["Sample checks", totals.sample_checks_started], ["Sample downloads", totals.sample_downloads]]} />
        </Block>
        <Block
          title="This browser"
          note="For your own devices: checks you run after this are not counted. Past counts are not changed. The free-check limit still applies. If you clear your cookies, exclude the browser again."
        >
          {thisSite !== "production" && (
            <p className="text-sm leading-6 text-foreground">
              You&apos;re on the {thisSite} site, so this changes only the {thisSite} counts. For production, open /admin on the live site.
            </p>
          )}
          <ExcludeBrowser excluded={excluded} />
        </Block>
      </div>

      <Block title={`Feedback (${data.feedback.length})`} note={`${dates}. Newest first. Feedback is deleted after 1 year.`}>
        {data.feedback.length === 0 ? (
          <p className="text-sm text-muted-foreground">No feedback in these dates.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.feedback.map((item, i) => (
              <Feedback key={i} item={item} />
            ))}
          </ul>
        )}
        {data.olderFeedback > 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            {data.olderFeedback} older not shown.{" "}
            <Link href={address(env, "all")} prefetch={false} className="rounded-sm text-foreground underline">
              Show all time
            </Link>
          </p>
        )}
      </Block>
    </div>
  );
}

// A row of links, the chosen one filled. Links, so the choice is in the address and Back works.
function Switch({ label, options }: { label: string; options: { name: string; href: string; on: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex w-fit max-w-full gap-1 rounded-xl border border-border bg-card p-1">
      {options.map(({ name, href, on }) => (
        <Button key={name} asChild size="sm" variant={on ? "default" : "ghost"} className="px-2.5 text-xs sm:px-3 sm:text-sm">
          <Link href={href} prefetch={false} scroll={false} aria-current={on ? "page" : undefined}>
            {name}
          </Link>
        </Button>
      ))}
    </nav>
  );
}

function Block({ title, note, className = "", children }: { title: string; note: string; className?: string; children: ReactNode }) {
  return (
    <Card className={`min-w-0 gap-4 py-4 sm:py-6 ${className}`}>
      <CardHeader className="gap-1 px-4 sm:px-6">
        <CardTitle className="text-base font-medium leading-6">
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription className="max-w-[640px] leading-5">{note}</CardDescription>
      </CardHeader>
      <CardContent className="min-w-0 px-4 sm:px-6">{children}</CardContent>
    </Card>
  );
}

function Pair({ items }: { items: [string, number][] }) {
  return (
    <dl className="grid grid-cols-2 gap-4">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-2xl font-medium leading-8 text-foreground">{number(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

// React shows the comment and email as plain text, so nothing a visitor typed can run here.
function Feedback({ item }: { item: FeedbackItem }) {
  return (
    <li className="py-4 text-sm leading-6 first:pt-0 last:pb-0">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
        <span className="font-medium text-foreground">{item.rating} out of 5</span>
        <Badge variant="outline">{item.source === "own" ? "Own resume" : "Sample"}</Badge>
        <span>
          {shortDate(item.date)} {item.date.slice(0, 4)}
        </span>
      </p>
      {item.comment && <p className="mt-1 max-w-[640px] whitespace-pre-line break-words text-foreground">{item.comment}</p>}
      {item.email && <p className="mt-1 break-all text-muted-foreground">{item.email}</p>}
    </li>
  );
}

// "Not configured", and the database not answering.
export function AdminMessage({ title, text }: { title: string; text?: string }) {
  return (
    <Card className="h-fit w-full max-w-[400px] gap-2">
      <CardHeader>
        <CardTitle className="text-2xl font-medium leading-8">
          <h1>{title}</h1>
        </CardTitle>
        {text && <CardDescription className="leading-6">{text}</CardDescription>}
      </CardHeader>
    </Card>
  );
}
