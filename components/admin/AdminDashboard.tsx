import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Day, Environment, FeedbackList, Numbers } from "@/lib/admin/data";
import { average, formatNumber, funnelSteps, percent } from "@/lib/admin/maths";
import { COUNTING_START, LAUNCH_DATE, type Range } from "@/lib/admin/ranges";
import type { MetricEvent } from "@/lib/ai/metrics";
import Block, { Empty, LoadError } from "./Block";
import FeedbackCards from "./FeedbackCards";
import { dateRange, longDate } from "./format";
import Funnel from "./Funnel";
import Glossary from "./Glossary";
import KpiCard from "./KpiCard";
import NumbersTable from "./NumbersTable";
import ReturningRing from "./ReturningRing";
import SampleChart from "./SampleChart";
import TrendChart, { type Series } from "./TrendChart";

// Read-only: numbers and feedback, nothing to edit or delete (Dev, 25 Dec: "a product I'd demo to a client").
const COLORS = {
  checks_started: "var(--color-chart-checks)",
  gap_filled_first: "var(--color-chart-gaps)",
  downloads: "var(--color-chart-downloads)",
};
const TREND: Series[] = [
  { key: "checks_started", title: "Checks started", color: COLORS.checks_started },
  { key: "gap_filled_first", title: "First gap filled", color: COLORS.gap_filled_first },
  { key: "downloads", title: "Downloads", color: COLORS.downloads },
];
const SAMPLE: Series[] = [
  { key: "sample_checks_started", title: "Sample checks", color: "var(--color-chart-sample-checks)" },
  { key: "sample_downloads", title: "Sample downloads", color: "var(--color-chart-sample-downloads)" },
];
const KPIS: { event: MetricEvent; title: string; help: string; color: string }[] = [
  { event: "checks_started", title: "Checks started", help: "Own resume against own job post", color: COLORS.checks_started },
  { event: "gap_filled_first", title: "First gap filled", help: "Checks where a first line was added", color: COLORS.gap_filled_first },
  { event: "downloads", title: "Downloads", help: "PDFs, sometimes several per check", color: COLORS.downloads },
  { event: "feedback_sent", title: "Feedback", help: "Ratings sent after a real check", color: "var(--color-foreground)" },
];
const IN_RANGE: Record<Range, string> = { launch: "since launch", "7d": "in the last 7 days", "30d": "in the last 30 days", all: "since counting began" };

// The dashboard's address. The defaults (production, since launch) stay out of it.
export function address(env: Environment, range: Range) {
  const query = new URLSearchParams();
  if (env !== "production") query.set("env", env);
  if (range !== "launch") query.set("range", range);
  return query.size ? `/admin?${query}` : "/admin";
}

// For the charts: one flat row per day.
const toPoints = (days: Day[], series: Series[]) =>
  days.map((day) => ({ date: day.date, ...Object.fromEntries(series.map(({ key }) => [key, day.counts && day.counts[key as MetricEvent]])) }));

type Props = { env: Environment; range: Range; numbers: Numbers | null; feedback: FeedbackList | null }; // null = couldn't be read

export default function AdminDashboard({ env, range, numbers, feedback }: Props) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {numbers ? <NumberBlocks range={range} numbers={numbers} /> : <NumberErrors />}
      <Feedback env={env} feedback={feedback} />
      <div className="mt-6">
        <Glossary />
      </div>
    </div>
  );
}

function NumberBlocks({ range, numbers }: { range: Range; numbers: Numbers }) {
  const { totals, days, previous } = numbers;
  const used = totals.checks_started + totals.gap_filled_first + totals.downloads > 0;
  const sampleUsed = totals.sample_checks_started + totals.sample_downloads > 0;
  const firstCounted = days.find((day) => day.counts)?.date;
  const beforeLabel = previous
    ? `vs ${dateRange(previous.from, previous.to)}`
    : range === "all"
      ? "Everything counted so far"
      : "No earlier period to compare";

  return (
    <>
      <Headline range={range} numbers={numbers} />

      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
        {KPIS.map(({ event, ...kpi }) => (
          <KpiCard
            key={event}
            {...kpi}
            value={totals[event]}
            values={days.map((day) => day.counts && day.counts[event])}
            before={previous && previous.totals[event]}
            beforeLabel={beforeLabel}
          />
        ))}
      </section>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <Block title="Funnel" note="From a check to a finished resume">
            {used ? (
              <Funnel
                steps={funnelSteps([
                  { title: "Checks", value: totals.checks_started },
                  { title: "First gap", value: totals.gap_filled_first },
                  { title: "Download", value: totals.downloads },
                ])}
              />
            ) : (
              <Empty />
            )}
            <p className="mt-auto pt-6 text-sm leading-5 text-muted-foreground">Downloads can exceed gaps (multiple downloads per check).</p>
          </Block>
        </div>
        <div className="min-w-0 lg:col-span-7">
          <Block title="Daily trend" note="Today isn't over yet, so its numbers can still grow.">
            {used ? <TrendChart points={toPoints(days, TREND)} series={TREND} launch={LAUNCH_DATE} /> : <Empty />}
            {!days[0].counts && firstCounted === COUNTING_START && (
              <p className="mt-4 text-sm leading-5 text-muted-foreground">Counting started on {longDate(COUNTING_START)}. The days before are blank.</p>
            )}
            <NumbersTable
              label="Exact numbers per day"
              days={days}
              columns={[...KPIS.map(({ event, title }) => ({ event, title })), { event: "wrong_match", title: "Wrong matches" }]}
            />
          </Block>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Block title="Sample usage" note="Portfolio & recruiter interest" action={<Badge variant="outline">Not real usage</Badge>}>
          <dl className="mb-6 grid grid-cols-2 gap-4">
            {SAMPLE.map(({ key, title, color }) => (
              <Figure key={key} label={title} value={formatNumber(totals[key as MetricEvent])} color={color} />
            ))}
          </dl>
          {sampleUsed ? <SampleChart points={toPoints(days, SAMPLE)} series={SAMPLE} /> : <Empty />}
          <NumbersTable label="Exact sample numbers per day" days={days} columns={SAMPLE.map(({ key, title }) => ({ event: key as MetricEvent, title }))} />
        </Block>

        <Block title="Returning browsers" note="Browsers aren't saved per day, so the date range doesn't change this." action={<Badge variant="outline">All time</Badge>}>
          {numbers.devicesTotal > 0 ? (
            <div className="flex flex-1 flex-col items-center gap-6 sm:flex-row sm:justify-center sm:gap-12">
              <ReturningRing total={numbers.devicesTotal} returning={numbers.devicesReturning} label={percent(numbers.devicesReturning, numbers.devicesTotal)} />
              <dl className="grid w-full grid-cols-2 gap-4 sm:w-auto sm:grid-cols-1 sm:gap-6">
                <Figure label="Browsers in total" value={formatNumber(numbers.devicesTotal)} />
                <Figure
                  label="Came back another day"
                  value={formatNumber(numbers.devicesReturning)}
                  more={percent(numbers.devicesReturning, numbers.devicesTotal)}
                  color="var(--color-chart-downloads)"
                />
              </dl>
            </div>
          ) : (
            <Empty>No browsers counted yet</Empty>
          )}
        </Block>
      </div>
    </>
  );
}

// The page's main point in one sentence, with the numbers marked like a found resume line.
function Headline({ range, numbers: { totals } }: { range: Range; numbers: Numbers }) {
  const count = (value: number, one: string, many: string) => <Mark>{`${formatNumber(value)} ${value === 1 ? one : many}`}</Mark>;
  return (
    <p className="enter-panel mb-2 text-2xl font-medium leading-9 text-foreground sm:mb-4 sm:text-[32px] sm:leading-12">
      {totals.checks_started === 0 && totals.downloads === 0 ? (
        <>No checks {IN_RANGE[range]} yet.</>
      ) : (
        <>
          {count(totals.checks_started, "check", "checks")} {IN_RANGE[range]}, {count(totals.gap_filled_first, "first gap", "first gaps")} filled and {count(totals.downloads, "download", "downloads")}
        </>
      )}
    </p>
  );
}
function Mark({ children }: { children: string }) {
  return <mark className="whitespace-nowrap rounded-sm bg-highlight box-decoration-clone px-2 text-success-strong">{children}</mark>;
}

function Figure({ label, value, more, color }: { label: string; value: string; more?: string; color?: string }) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-sm leading-5 text-muted-foreground">
        {color && <span aria-hidden="true" className="size-3 shrink-0 rounded-sm" style={{ background: color }} />}
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-medium leading-8 tabular-nums text-foreground">
        {value}
        {more && <span className="ml-2 text-sm font-normal text-muted-foreground">{more}</span>}
      </dd>
    </div>
  );
}

function Feedback({ env, feedback }: Pick<Props, "env" | "feedback">) {
  const count = feedback?.items.length ?? 0;
  return (
    <Block
      title="Feedback"
      note={count > 0 ? `${formatNumber(count)} ${count === 1 ? "rating" : "ratings"}, ${average(feedback!.items.map((item) => item.rating))} out of 5 on average. Newest first.` : "What people said after their download"}
    >
      {!feedback ? <LoadError /> : count === 0 ? <Empty>No feedback in this range yet. It shows up here when someone rates their result.</Empty> : <FeedbackCards items={feedback.items} />}
      {feedback && feedback.older > 0 && (
        <p className="mt-6 text-sm text-muted-foreground">
          {formatNumber(feedback.older)} older not shown.{" "}
          <Link href={address(env, "all")} prefetch={false} scroll={false} className="rounded-sm text-foreground underline underline-offset-4">
            Show all time
          </Link>
        </p>
      )}
    </Block>
  );
}

// The numbers couldn't be read: every card says so, none shows a 0 that isn't true.
function NumberErrors() {
  return (
    <>
      <Block title="Key numbers">
        <LoadError />
      </Block>
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {["Funnel", "Daily trend", "Sample usage", "Returning browsers"].map((title) => (
          <Block key={title} title={title}>
            <LoadError />
          </Block>
        ))}
      </div>
    </>
  );
}

// Same grid and heights as the real page, so nothing jumps when the numbers arrive.
export function DashboardSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4 sm:gap-6">
      <span className="sr-only">Loading the numbers…</span>
      <Skeleton className="mb-4 h-12 w-full max-w-[800px]" />
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <Skeleton key={card} className="h-52 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        <Skeleton className="h-[480px] rounded-2xl lg:col-span-5" />
        <Skeleton className="h-[480px] rounded-2xl lg:col-span-7" />
      </div>
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

// "Not configured"
export function AdminMessage({ title }: { title: string }) {
  return (
    <Card className="h-fit w-full max-w-[400px] gap-2">
      <CardHeader>
        <CardTitle className="text-2xl font-medium leading-8">
          <h1>{title}</h1>
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
