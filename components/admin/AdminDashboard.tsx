import Link from "next/link";
import type { ReactNode } from "react";
import { ENVIRONMENTS, percent, type DashboardData, type Environment, type FeedbackItem } from "@/lib/admin/data";
import type { MetricEvent } from "@/lib/ai/metrics";
import DailyChart, { roundTop, shortDate } from "./DailyChart";
import ExcludeBrowser from "./ExcludeBrowser";

// NEW screen (Dev designs it later). Read-only: numbers and feedback, nothing to edit or delete.
const ENV_NAMES: Record<Environment, string> = { production: "Production", preview: "Preview", development: "Development" };
const CHARTS: { event: MetricEvent; title: string }[] = [
  { event: "checks_started", title: "Checks started" },
  { event: "gap_filled_first", title: "First gap filled" },
  { event: "downloads", title: "Downloads" },
];
const TABLE: { event: MetricEvent; title: string }[] = [
  ...CHARTS,
  { event: "feedback_sent", title: "Feedback sent" },
  { event: "wrong_match", title: "Wrong matches" },
];

type Props = { env: Environment; data: DashboardData; excluded: boolean; thisSite: Environment };

export default function AdminDashboard({ env, data, excluded, thisSite }: Props) {
  const { totals, days } = data;
  const top = roundTop(Math.max(1, ...days.flatMap((day) => CHARTS.map((chart) => day.counts[chart.event]))));
  const funnel = [
    { title: "Checks started", value: totals.checks_started, step: "" },
    { title: "First gap filled", value: totals.gap_filled_first, step: `${percent(totals.gap_filled_first, totals.checks_started)} of checks` },
    {
      title: "Downloads",
      value: totals.downloads,
      step: `${percent(totals.downloads, totals.checks_started)} of checks · ${percent(totals.downloads, totals.gap_filled_first)} of first gaps`,
    },
  ];

  return (
    // min-w-0: the wide table scrolls inside its own box, never the page
    <div className="flex w-full min-w-0 max-w-[960px] flex-col gap-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-primary sm:text-[32px] sm:leading-10">Admin</h1>
          <p className="mt-2 text-sm text-secondary">Read-only. Days are in India time.</p>
        </div>
        <nav aria-label="Which counts to show" className="flex gap-4 text-sm">
          {ENVIRONMENTS.map((name) => (
            <Link
              key={name}
              href={name === "production" ? "/admin" : `/admin?env=${name}`}
              prefetch={false}
              aria-current={name === env ? "page" : undefined}
              className={`border-b-2 pb-1 ${name === env ? "border-action text-primary" : "border-transparent text-secondary hover:text-primary"}`}
            >
              {ENV_NAMES[name]}
            </Link>
          ))}
        </nav>
      </div>

      <Section title="Totals" note="Since counting began.">
        <Tiles
          tiles={[
            ["Checks started", totals.checks_started],
            ["First gap filled", totals.gap_filled_first],
            ["Downloads", totals.downloads],
            ["Feedback sent", totals.feedback_sent],
            ["Wrong matches", totals.wrong_match],
            ["Browsers", data.devicesTotal],
            ["Browsers that came back", data.devicesReturning],
          ]}
        />
      </Section>

      <Section
        title="Funnel"
        note="From all-time totals. Every download is counted, also a second one in the same check or one without a filled gap, so its share can go over 100%."
      >
        <ol className="flex flex-col gap-4">
          {funnel.map(({ title, value, step }) => (
            <li key={title}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                <span className="text-primary">
                  {title}: <span className="font-medium">{value.toLocaleString("en-IN")}</span>
                </span>
                <span className="text-secondary">{step}</span>
              </div>
              <div aria-hidden="true" className="mt-2 h-2 rounded-full bg-default/40">
                <div
                  className="h-2 rounded-full bg-action"
                  style={{ width: `${totals.checks_started ? Math.min(100, (value / totals.checks_started) * 100) : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Last 14 days" note="All three charts use the same scale.">
        <div className="grid gap-8 md:grid-cols-3">
          {CHARTS.map(({ event, title }) => (
            <DailyChart key={event} title={title} event={event} days={days} top={top} />
          ))}
        </div>
        <details className="mt-6">
          <summary className="w-fit cursor-pointer rounded-sm py-3 text-sm text-primary underline sm:py-1">Show the numbers as a table</summary>
          {/* tabIndex: lets the keyboard scroll the table sideways on a small screen */}
          <div tabIndex={0} role="region" aria-label="Counts per day" className="mt-3 overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
              <thead className="text-secondary">
                <tr className="border-b border-default">
                  <th scope="col" className="py-2 pr-4 font-normal">
                    Date
                  </th>
                  {TABLE.map(({ event, title }) => (
                    <th key={event} scope="col" className="py-2 pl-4 text-right font-normal">
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-primary">
                {[...days].reverse().map((day) => (
                  <tr key={day.date} className="border-b border-default">
                    <th scope="row" className="py-2 pr-4 font-normal">
                      {shortDate(day.date)}
                    </th>
                    {TABLE.map(({ event }) => (
                      <td key={event} className="py-2 pl-4 text-right">
                        {day.counts[event]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Section>

      <Section title="Sample usage" note="Checks with the sample job post and resume. Never part of the counts above.">
        <Tiles
          tiles={[
            ["Sample checks started", totals.sample_checks_started],
            ["Sample downloads", totals.sample_downloads],
          ]}
        />
      </Section>

      <Section
        title="This browser"
        note="For your own devices: checks you run after this are not counted. Past counts are not changed. The free-check limit still applies. If you clear your cookies, exclude the browser again."
      >
        {thisSite !== "production" && (
          <p className="mt-2 text-sm leading-6 text-primary">
            You&apos;re on the {thisSite} site, so this changes only the {thisSite} counts. For production, open /admin on the live site.
          </p>
        )}
        <ExcludeBrowser excluded={excluded} />
      </Section>

      <Section title={`Feedback (${data.feedback.length})`} note="Newest first. Feedback is deleted after 1 year.">
        {data.feedback.length === 0 ? (
          <p className="text-sm text-secondary">No feedback yet.</p>
        ) : (
          <ul className="border-t border-default">
            {data.feedback.map((item, i) => (
              <Feedback key={i} item={item} />
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-medium text-primary">{title}</h2>
      <p className="mb-4 mt-1 max-w-[640px] text-sm leading-6 text-secondary">{note}</p>
      {children}
    </section>
  );
}

function Tiles({ tiles }: { tiles: [string, number][] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      {tiles.map(([label, value]) => (
        <div key={label} className="flex flex-col justify-between gap-2 rounded-xl border border-default bg-surface p-4">
          <dt className="text-sm leading-5 text-secondary">{label}</dt>
          <dd className="text-2xl font-medium text-primary">{value.toLocaleString("en-IN")}</dd>
        </div>
      ))}
    </dl>
  );
}

// React shows the comment and email as plain text, so nothing a visitor typed can run here.
function Feedback({ item }: { item: FeedbackItem }) {
  return (
    <li className="border-b border-default py-4 text-sm leading-6">
      <p className="flex flex-wrap gap-x-4 text-secondary">
        <span className="font-medium text-primary">{item.rating} out of 5</span>
        <span>{item.source === "own" ? "Own resume" : "Sample"}</span>
        <span>
          {shortDate(item.date)} {item.date.slice(0, 4)}
        </span>
      </p>
      {item.comment && <p className="mt-1 max-w-[640px] whitespace-pre-line break-words text-primary">{item.comment}</p>}
      {item.email && <p className="mt-1 break-all text-secondary">{item.email}</p>}
    </li>
  );
}

// "Not configured", and the database not answering.
export function AdminMessage({ title, text }: { title: string; text?: string }) {
  return (
    <div className="w-full max-w-[360px]">
      <h1 className="text-2xl font-medium text-primary">{title}</h1>
      {text && <p className="mt-2 text-sm leading-6 text-secondary">{text}</p>}
    </div>
  );
}
