import { useState } from "react";
import type { Card } from "@/lib/ai/types";
import { ChevronDownIcon } from "./icons";
import { CARD, COMING_SOON } from "./s4Copy";

/*
  One requirement on the board. Looks from the Figma JPGs (3a / M3):
  - Needs your input: grey row, no border, › arrow box on the right.
    Only the ARROW opens the gap (not the whole row).
  - Not shown: grey row with a border + grey "Not shown" pill.
    The whole ROW is the button ("I've done this").
  - Shown: white card with a border, the resume line word for word,
    then "Job post line" and "Not a match?" as small text links.
  Must have pill only where the data says mustHave (never guessed).
  No AI suggestion is ever shown here (card.suggestion / card.hintLine are data only).

  All text comes from the user's own job post and resume, so React escapes it:
  we never use dangerouslySetInnerHTML.
*/
type RequirementCardProps = {
  card: Card;
  onWrong: (id: string) => void; // "Not a match?" (Shown cards only)
};

// An invisible 44px tap area around a small button (CLAUDE.md: padding only, the look doesn't change).
// New concept: a ::before box. Example: a 24px arrow gets an invisible 44px box on top, so a thumb can hit it.
const TAP_44 = "relative before:absolute before:left-1/2 before:top-1/2 before:h-11 before:w-11 before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']";
const TAP_44_TALL = "relative before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-['']";

function MustHavePill() {
  return <span className="shrink-0 rounded bg-action px-2 py-0.5 text-xs leading-5 text-white">{CARD.mustHave}</span>;
}

// "Coming soon" under a card. Present from the start (empty), so screen readers announce it.
function Soon({ on }: { on: boolean }) {
  return (
    <p role="status" className={on ? "mt-1 text-sm leading-5 text-secondary" : ""}>
      {on ? COMING_SOON : ""}
    </p>
  );
}

export default function RequirementCard({ card, onWrong }: RequirementCardProps) {
  const [whyOpen, setWhyOpen] = useState(false);
  const [soon, setSoon] = useState(false); // arrow / row pressed (S5 not built yet)
  const titleId = `title-${card.id}`;
  const whyId = `why-${card.id}`;

  // id + tabIndex -1: after "Not a match?", focus can move to this card in its new place.
  const cardProps = { id: `card-${card.id}`, tabIndex: -1, "aria-labelledby": titleId };

  // ---------- Needs your input (and related work, until S5 shows it differently) ----------
  if (card.status === "needs_input" || card.status === "related") {
    return (
      <article {...cardProps} className="rounded-xl bg-subtle px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <h3 id={titleId} className="text-base leading-6 text-primary">
            {card.requirement}
          </h3>
          <div className="flex shrink-0 items-center gap-3">
            {card.mustHave && <MustHavePill />}
            <button
              type="button"
              onClick={() => setSoon(true)}
              aria-label={CARD.addThis(card.requirement)}
              title={CARD.addThis(card.requirement)}
              className={`flex h-6 w-6 items-center justify-center rounded border border-default bg-surface text-primary hover:bg-subtle ${TAP_44}`}
            >
              <ChevronDownIcon className="h-4 w-4 -rotate-90" />
            </button>
          </div>
        </div>
        <Soon on={soon} />
      </article>
    );
  }

  // ---------- Not shown: the whole row is "I've done this" ----------
  if (card.status === "not_shown") {
    return (
      <article {...cardProps}>
        <button
          type="button"
          onClick={() => setSoon(true)}
          aria-label={CARD.doneThis(card.requirement)}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-default bg-subtle px-4 py-3 text-left hover:border-secondary/40"
        >
          {/* span, not h3: a button may not hold a heading */}
          <span id={titleId} className="text-base leading-6 text-primary">
            {card.requirement}
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {card.mustHave && <MustHavePill />}
            <span className="rounded bg-default/40 px-2 py-0.5 text-xs leading-5 text-secondary">{CARD.notShownPill}</span>
          </span>
        </button>
        <div className="px-4">
          <Soon on={soon} />
        </div>
      </article>
    );
  }

  // ---------- Shown: the exact resume line, word for word (CLAUDE.md) ----------
  return (
    <article {...cardProps} className="rounded-xl border border-default bg-surface px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <h3 id={titleId} className="text-base leading-6 text-primary">
          {card.requirement}
        </h3>
        {card.mustHave && <MustHavePill />}
      </div>
      {card.resumeLine && <p className="mt-2 text-sm leading-5 text-secondary">&quot;{card.resumeLine}&quot;</p>}

      {/* Small text links, always on one line */}
      <div className="mt-2 flex items-center gap-4 whitespace-nowrap">
        <button
          type="button"
          aria-expanded={whyOpen}
          aria-controls={whyId}
          onClick={() => setWhyOpen((open) => !open)}
          className={`rounded-sm text-sm leading-5 text-secondary underline underline-offset-2 hover:text-primary ${TAP_44_TALL}`}
        >
          {whyOpen ? CARD.hideWhy : CARD.why}
        </button>
        <button
          type="button"
          onClick={() => onWrong(card.id)}
          className={`rounded-sm text-sm leading-5 text-secondary underline underline-offset-2 hover:text-primary ${TAP_44_TALL}`}
        >
          {CARD.wrong}
        </button>
      </div>

      {/* "Job post line": the exact job-post line this card came from */}
      <p id={whyId} hidden={!whyOpen} className="mt-2 text-sm leading-5 text-secondary">
        {CARD.whyFrom} &quot;{card.jobPostLine}&quot;
      </p>
    </article>
  );
}
