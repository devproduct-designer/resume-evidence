import { useState } from "react";
import type { BoardGroups } from "@/lib/ai/board";
import type { StatusCounts } from "@/lib/ai/counts";
import type { Blocker, Card } from "@/lib/ai/types";
import RequirementCard from "./RequirementCard";
import SummaryCard from "./SummaryCard";
import { ChevronDownIcon } from "./icons";
import { BOARD, FIELD_NOTE } from "./s4Copy";

/*
  Pieces shared by the desktop board (right column) and the mobile sheet.
*/

// Field note: resume is for a different kind of role. Never blocks, never counted.
export function FieldNote() {
  return (
    <section aria-label="Note" className="rounded-xl border border-default bg-surface px-4 py-3.5">
      <p className="text-base text-primary">{FIELD_NOTE.title}</p>
      <p className="mt-1 text-sm leading-5 text-secondary">{FIELD_NOTE.body}</p>
    </section>
  );
}

// The job post's own words for a blocker: the checked detail ("On-site, Berlin"),
// or the whole job-post line when there is none.
export function blockerWords(b: Blocker): string {
  return b.detail || b.jobPostLine;
}

// Blocker flags (location, work authorisation, level): above the cards, never counted.
// "Check before applying: Location — On-site, Berlin."
export function BlockerFlags({ blockers }: { blockers: Blocker[] }) {
  if (blockers.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {blockers.map((b, i) => {
        const words = blockerWords(b);
        const end = /[.!?]$/.test(words) ? "" : "."; // no double full stop
        return (
          <li key={i} className="rounded-xl bg-blocker-soft px-4 py-3 text-sm leading-5 text-error-strong">
            <strong className="font-medium">{BOARD.blockerPrefix}</strong> {BOARD.blockerKind[b.kind]} — {words}
            {end}
          </li>
        );
      })}
    </ul>
  );
}

// S5: what the cards need from the gap loop (none in plain S4 tests).
export type GapLinks = {
  onOpen?: (card: Card) => void; // the arrow / the Not shown row
  openCard?: { id: string; editing: boolean } | null; // the card being answered in the chat
};

// A list of cards, or the v2 empty text when there are none.
export function CardList({ cards, empty, onWrong, gap }: { cards: Card[]; empty: string; onWrong: (id: string) => void; gap?: GapLinks }) {
  if (cards.length === 0) {
    return <p className="rounded-xl bg-subtle px-4 py-3.5 text-base text-secondary">{empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {cards.map((card) => (
        <li key={card.id}>
          <RequirementCard
            card={card}
            onWrong={onWrong}
            onOpen={gap?.onOpen}
            open={gap?.openCard?.id === card.id ? gap.openCard : null}
          />
        </li>
      ))}
    </ul>
  );
}

// tabIndex -1: "Pick a different gap" moves focus to the Needs your input title.
function SectionTitle({ id, label, n }: { id: string; label: string; n: number }) {
  return (
    <h2 id={id} tabIndex={-1} className="mb-4 text-base font-medium uppercase text-primary focus:outline-none">
      {label} ({n})
    </h2>
  );
}

// Shown cards stay collapsed (v2): the first ones, then "View all (n)".
const COLLAPSED_SHOWN = 2;

type ResultsBoardProps = {
  groups: BoardGroups;
  counts: StatusCounts;
  nextStep: string;
  blockers: Blocker[];
  showFieldNote: boolean;
  allShown: boolean;
  onWrong: (id: string) => void;
  gap?: GapLinks;
  needsEmpty?: string; // S5: "All gaps reviewed" once the loop has gone through them (JPG 5d)
};

// DESKTOP board (right column). JPG 3a: summary → blocker → Needs your input → Not shown → line → Shown.
export default function ResultsBoard({
  groups,
  counts,
  nextStep,
  blockers,
  showFieldNote,
  allShown,
  onWrong,
  gap,
  needsEmpty = BOARD.noGaps,
}: ResultsBoardProps) {
  const [shownOpen, setShownOpen] = useState(false);
  const shownCards = shownOpen ? groups.shown : groups.shown.slice(0, COLLAPSED_SHOWN);
  const canExpand = groups.shown.length > COLLAPSED_SHOWN;

  return (
    <div className="flex flex-col gap-5">
      {showFieldNote && <FieldNote />}
      <SummaryCard headingLevel="h1" counts={counts} nextStep={nextStep} />
      <BlockerFlags blockers={blockers} />

      {/* JPG 4b: when everything is shown, only the Shown section */}
      {!allShown && (
        <>
          <section aria-labelledby="sec-needs" className="mt-1">
            <SectionTitle id="sec-needs" label={BOARD.needsInput} n={counts.needsInput} />
            <CardList cards={groups.needsInput} empty={needsEmpty} onWrong={onWrong} gap={gap} />
          </section>

          {groups.related.length > 0 && (
            <section aria-labelledby="sec-related">
              <SectionTitle id="sec-related" label={BOARD.related} n={counts.related} />
              <CardList cards={groups.related} empty={BOARD.none} onWrong={onWrong} gap={gap} />
            </section>
          )}

          <section aria-labelledby="sec-not-shown">
            <SectionTitle id="sec-not-shown" label={BOARD.notShown} n={counts.notShown} />
            <CardList cards={groups.notShown} empty={BOARD.none} onWrong={onWrong} gap={gap} />
          </section>

          <hr className="border-default" />
        </>
      )}

      <section aria-labelledby="sec-shown">
        <SectionTitle id="sec-shown" label={BOARD.shown} n={counts.shown} />
        <div id="shown-list">
          <CardList cards={shownCards} empty={BOARD.noneShown} onWrong={onWrong} gap={gap} />
        </div>
        {canExpand && (
          <button
            type="button"
            aria-expanded={shownOpen}
            aria-controls="shown-list"
            onClick={() => setShownOpen((open) => !open)}
            className="mx-auto mt-4 flex h-9 items-center gap-2 rounded-lg px-2 text-base text-primary hover:bg-subtle"
          >
            {BOARD.viewAll(counts.shown)}
            <ChevronDownIcon className={`h-5 w-5 ${shownOpen ? "rotate-180" : ""}`} />
          </button>
        )}
      </section>
    </div>
  );
}
