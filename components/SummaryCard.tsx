import type { StatusCounts } from "@/lib/ai/counts";
import type { GroupKey } from "@/lib/ai/board";
import { SUMMARY } from "./s4Copy";

/*
  "Your resume already shows X of Y" + coloured bar + legend + next step (JPG 3a / M3).
  Every number comes from countStatuses() (CLAUDE.md: the same numbers everywhere).
  Related work is its own colour and is never counted as shown.

  Mobile: the legend counts are buttons that open the board on that group,
  and a "View board" button sits at the bottom (Dev's decision #11).
*/

// Bar and legend colours. The board sheet's tab dots use the same ones.
export const GROUP_DOT: Record<GroupKey | "related", string> = {
  shown: "bg-shown",
  related: "bg-related-work",
  needsInput: "bg-needs-input",
  notShown: "bg-default", // light grey, like the JPG
};

type SummaryCardProps = {
  counts: StatusCounts;
  nextStep: string;
  headingLevel?: "h1" | "h2" | "h3"; // h1 on S4/S5: the biggest title on the screen (Dev 18 Dec)
  onPickGroup?: (group: GroupKey) => void; // mobile only
  onViewBoard?: () => void; // mobile only
};

export default function SummaryCard({ counts, nextStep, headingLevel = "h2", onPickGroup, onViewBoard }: SummaryCardProps) {
  const Heading = headingLevel;
  const parts: { key: GroupKey | "related"; n: number }[] = [
    { key: "shown", n: counts.shown },
    { key: "related", n: counts.related },
    { key: "needsInput", n: counts.needsInput },
    { key: "notShown", n: counts.notShown },
  ];
  const legend: { key: GroupKey | "related"; label: string; n: number }[] = [
    { key: "shown", label: SUMMARY.shown, n: counts.shown },
    // Only when there is some (Dev 23 Dec)
    ...(counts.related > 0 ? [{ key: "related" as const, label: SUMMARY.related, n: counts.related }] : []),
    { key: "needsInput", label: SUMMARY.needsInput, n: counts.needsInput },
    { key: "notShown", label: SUMMARY.notShown, n: counts.notShown },
  ];

  return (
    <section className="rounded-xl border border-default bg-surface px-4 py-4 sm:px-6 sm:py-5">
      {/* "4 of 12" never breaks: the numbers stay together on one line */}
      <Heading className="text-xl font-medium text-primary">
        {SUMMARY.titleBefore}
        <span className="whitespace-nowrap">{SUMMARY.titleCount(counts.shown, counts.total)}</span>
      </Heading>

      {/* Bar: decoration only, the legend below says the same in words */}
      <div aria-hidden="true" className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full">
        {parts
          .filter((p) => p.n > 0)
          .map((p) => (
            <span key={p.key} className={GROUP_DOT[p.key]} style={{ flexGrow: p.n }} />
          ))}
      </div>

      {/* Mobile (counts are buttons): 12px between rows, so the invisible 44px tap areas
          of two rows never overlap (Dev 18 Dec). */}
      <ul className={`mt-3 flex flex-wrap gap-x-4 text-sm text-primary ${onPickGroup ? "gap-y-3" : "gap-y-1"}`}>
        {legend.map((item) => {
          const content = (
            <>
              <span aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 rounded-sm ${GROUP_DOT[item.key]}`} />
              <span>
                {item.label} <span className="text-secondary">({item.n})</span>
              </span>
            </>
          );
          return (
            <li key={item.key}>
              {onPickGroup ? (
                // Mobile: tap a count to open that group on the board.
                <button
                  type="button"
                  // Related work has no tab of its own: it sits under "Shown"
                  onClick={() => onPickGroup(item.key === "related" ? "shown" : item.key)}
                  className="-mx-1 flex min-h-8 items-center gap-2 rounded px-1 hover:bg-subtle"
                >
                  {content}
                </button>
              ) : (
                <span className="flex items-center gap-2">{content}</span>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-3 border-t border-default pt-3 text-sm text-primary">{nextStep}</p>

      {onViewBoard && (
        <button
          type="button"
          onClick={onViewBoard}
          aria-haspopup="dialog"
          className="mt-3 h-9 w-full rounded-lg border border-default bg-surface text-sm text-primary hover:bg-subtle"
        >
          {SUMMARY.viewBoard}
        </button>
      )}
    </section>
  );
}
