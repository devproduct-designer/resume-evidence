import { useState } from "react";
import type { Card } from "@/lib/ai/types";
import { ChevronDownIcon } from "./icons";
import { CARD, COMING_SOON } from "./s4Copy";
import { GAP_BOARD } from "./s5Copy";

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
  onOpen?: (card: Card) => void; // S5: the arrow / the Not shown row opens this gap in the chat
  open?: { editing: boolean } | null; // S5: this card is being answered in the chat now
};

// S5 (JPG 4a / 4e): the card being answered gets a green border and a note under its name.
function OpenNote({ open }: { open?: { editing: boolean } | null }) {
  if (!open) return null;
  return <p className="mt-1 text-sm leading-5 text-success">{open.editing ? GAP_BOARD.editing : GAP_BOARD.answering}</p>;
}
const OPEN_LOOK = "border border-shown bg-highlight";

// A line the user added in S5: green box, no quotes (JPG 5c). Blue for related work.
function AddedLine({ line, related }: { line: string; related: boolean }) {
  return (
    <p
      className={`mt-2 rounded border-l-4 px-3 py-2 text-sm leading-5 text-primary ${
        related ? "border-l-related-work bg-subtle" : "border-l-shown bg-highlight"
      }`}
    >
      {line}
    </p>
  );
}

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

export default function RequirementCard({ card, onWrong, onOpen, open }: RequirementCardProps) {
  const [whyOpen, setWhyOpen] = useState(false);
  const [soon, setSoon] = useState(false); // only if no gap loop is attached
  const titleId = `title-${card.id}`;
  const whyId = `why-${card.id}`;
  const openGap = () => (onOpen ? onOpen(card) : setSoon(true));

  // id + tabIndex -1: after "Not a match?", focus can move to this card in its new place.
  const cardProps = { id: `card-${card.id}`, tabIndex: -1, "aria-labelledby": titleId };

  // ---------- Needs your input ----------
  if (card.status === "needs_input") {
    return (
      <article {...cardProps} className={`rounded-xl px-4 py-4 ${open ? OPEN_LOOK : "bg-subtle"}`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 id={titleId} className="text-base leading-6 text-primary">
              {card.requirement}
            </h3>
            <OpenNote open={open} />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {card.mustHave && <MustHavePill />}
            <button
              type="button"
              onClick={openGap}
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

  // ---------- Related work added (S5 "Similar work"): blue line, never counted as Shown ----------
  if (card.status === "related") {
    return (
      <article {...cardProps} className="rounded-xl border border-default bg-surface px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <h3 id={titleId} className="text-base leading-6 text-primary">
            {card.requirement}
          </h3>
          {card.mustHave && <MustHavePill />}
        </div>
        {card.addedLine && <AddedLine line={card.addedLine} related />}
      </article>
    );
  }

  // ---------- Not shown: the whole row is "I've done this" ----------
  if (card.status === "not_shown") {
    return (
      <article {...cardProps}>
        <button
          type="button"
          onClick={openGap}
          aria-label={CARD.doneThis(card.requirement)}
          className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left ${
            open ? OPEN_LOOK : "border border-default bg-subtle hover:border-secondary/40"
          }`}
        >
          {/* span, not h3: a button may not hold a heading */}
          <span>
            <span id={titleId} className="block text-base leading-6 text-primary">
              {card.requirement}
            </span>
            {open && <span className="mt-1 block text-sm leading-5 text-success">{open.editing ? GAP_BOARD.editing : GAP_BOARD.answering}</span>}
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
      {card.addedLine ? (
        <AddedLine line={card.addedLine} related={false} />
      ) : (
        card.resumeLine && <p className="mt-2 text-sm leading-5 text-secondary">&quot;{card.resumeLine}&quot;</p>
      )}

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
        {/* A line the user just added is theirs: "Not a match?" is for matches we made (Undo removes it) */}
        {!card.addedLine && (
          <button
            type="button"
            onClick={() => onWrong(card.id)}
            className={`rounded-sm text-sm leading-5 text-secondary underline underline-offset-2 hover:text-primary ${TAP_44_TALL}`}
          >
            {CARD.wrong}
          </button>
        )}
      </div>

      {/* "Job post line": the exact job-post line this card came from */}
      <p id={whyId} hidden={!whyOpen} className="mt-2 text-sm leading-5 text-secondary">
        {CARD.whyFrom} &quot;{card.jobPostLine}&quot;
      </p>
    </article>
  );
}
