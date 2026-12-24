import { COUNTING_START, KEPT_DAYS } from "@/lib/admin/ranges";
import { longDate } from "./format";

const WORDS: [string, string][] = [
  ["Checks started", "Someone checked their own resume against their own job post."],
  ["First gap filled", "The first line someone added in a check. Counted once per check."],
  ["Downloads", "PDFs downloaded. One check can have several."],
  ["Feedback", "Ratings sent after a real check. The feedback list also shows ratings from the sample."],
  ["Wrong matches", "Someone clicked \"Not a match?\" on a requirement. In the exact numbers under Daily trend."],
  ["Sample usage", "Checks and downloads with the built-in sample. Never part of the other numbers."],
  ["Browsers", "Browsers that ran a real check. One person can have several."],
  ["Came back", "Browsers that ran a real check on at least two different days."],
];

export default function Glossary() {
  return (
    <section aria-labelledby="glossary" className="border-t border-border pt-8 text-sm leading-6">
      <h2 id="glossary" className="text-lg font-medium text-foreground">
        What the numbers mean
      </h2>
      <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {WORDS.map(([word, meaning]) => (
          <div key={word}>
            <dt className="font-medium text-foreground">{word}</dt>
            <dd className="text-muted-foreground">{meaning}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex max-w-[720px] flex-col gap-2 text-muted-foreground">
        <p>
          Counting started on {longDate(COUNTING_START)}. Days are India days. Daily numbers are deleted after {KEPT_DAYS} days and feedback after 1 year; all-time totals stay. Resumes and job posts are never
          stored; an email only when someone gave one with their feedback.
        </p>
        <p>Your own browsers are excluded from new counts once you exclude each of them at the top of this page.</p>
      </div>
    </section>
  );
}
