import { useEffect, useRef, useState, type Ref } from "react";
import { countStatuses } from "@/lib/ai/counts";
import { checkEditedLine } from "@/lib/ai/draftGuard";
import { addedLines, changeLine } from "@/lib/ai/gapLoop";
import type { Card } from "@/lib/ai/types";
import type { Placement } from "@/lib/resume/build";
import Button from "./Button";
import FieldError from "./FieldError";
import { CheckIcon } from "./icons";
import ReadyHero from "./ReadyHero";
import { READY } from "./s6Copy";
import { GAP } from "./s5Copy";
import { GROUP_DOT } from "./SummaryCard";

/*
  S6 Resume ready (JPG 6a–6d).
  - The list of every new line (related lines in blue), each with "Change" (edit in place).
  - "Where should new lines go?": asked once, here, for all new lines (Dev). Only with 1+ line.
  - 0 lines added: "Your resume stays as it was." (6c) — the resume is not touched.
  - Gaps not answered ("I'm done" early, 6b): said plainly, nothing added for them.
  Every number comes from countStatuses() (the same numbers everywhere).
*/

type ReadyStepProps = {
  cards: Card[];
  placement: Placement;
  headingRef: Ref<HTMLHeadingElement>;
  onCardsChange: (cards: Card[]) => void;
  onPlacement: (p: Placement) => void;
  onBack: () => void; // back to the gap loop (S4/S5), nothing lost
  onNext: () => void; // S7
};

const PILL =
  "inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3 py-1.5 text-sm leading-5 border-default bg-surface text-primary has-[input:checked]:border-action has-[input:checked]:bg-action has-[input:checked]:text-white has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-action";
// Text box (same as S5). Its focus border comes from globals.css (2px, no gap, nothing moves).
const BOX = "block h-20 w-full resize-none rounded-lg border bg-surface px-3 py-3 text-sm text-primary";

export default function ReadyStep({ cards, placement, headingRef, onCardsChange, onPlacement, onBack, onNext }: ReadyStepProps) {
  const counts = countStatuses(cards);
  const added = addedLines(cards);
  const n = added.length;
  const stoppedEarly = counts.needsInput > 0;

  // Bar parts: same colours as the S4 summary card. Decoration only (the title says it in words).
  const parts = [
    { key: "shown" as const, n: counts.shown },
    { key: "related" as const, n: counts.related },
    { key: "needsInput" as const, n: counts.needsInput },
    { key: "notShown" as const, n: counts.notShown },
  ];
  const legend = [
    { key: "shown" as const, label: READY.legend.shown, n: counts.shown },
    ...(counts.related > 0 ? [{ key: "related" as const, label: READY.legend.related, n: counts.related }] : []),
    { key: "needsInput" as const, label: READY.legend.needsInput, n: counts.needsInput },
    { key: "notShown" as const, label: READY.legend.notShown, n: counts.notShown },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <ReadyHero subtitle={READY.subtitle} headingRef={headingRef} />

      <div className="mx-auto w-full max-w-[692px] px-4 pb-16">
        <section aria-labelledby="ready-title" className="rounded-xl border border-default bg-surface px-4 py-5 sm:px-6 sm:py-6">
          <h2 id="ready-title" className="text-xl font-medium text-primary">
            {n > 0 ? READY.added(n, counts.shown, counts.total) : READY.unchanged}
          </h2>

          <div aria-hidden="true" className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
            {parts
              .filter((p) => p.n > 0)
              .map((p) => (
                <span key={p.key} className={GROUP_DOT[p.key]} style={{ flexGrow: p.n }} />
              ))}
          </div>

          {/* Legend: in 6a / 6d (lines added, every gap answered). 6b and 6c have a sentence instead. */}
          {n > 0 && !stoppedEarly && (
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-primary">
              {legend.map((item) => (
                <li key={item.key} className="flex items-center gap-2">
                  <span aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 rounded-sm ${GROUP_DOT[item.key]}`} />
                  <span>
                    {item.label} <span className="text-secondary">({item.n})</span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {n === 0 && <p className="mt-4 text-sm text-secondary">{READY.unchangedNote(counts.shown, counts.total)}</p>}

          {/* Asked once, for all new lines (Dev). Native radio buttons drawn as pills. */}
          {n > 0 && (
            <fieldset className="mt-5">
              <legend className="text-sm text-primary">{READY.placeQuestion}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["top", "end"] as const).map((p) => (
                  <label key={p} className={PILL}>
                    <input
                      type="radio"
                      name="placement"
                      value={p}
                      checked={placement === p}
                      onChange={() => onPlacement(p)}
                      className="sr-only"
                    />
                    {p === "top" ? READY.placeTop : READY.placeEnd}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {n > 0 && (
            <ul className="mt-5 flex flex-col gap-4">
              {added.map((c) => (
                <AddedLine key={c.id} card={c} onSave={(line) => onCardsChange(changeLine(cards, c.id, line))} />
              ))}
            </ul>
          )}

          {stoppedEarly && n > 0 && <p className="mt-4 text-sm text-secondary">{READY.notAnswered(counts.needsInput)}</p>}

          <div className="mt-6 flex flex-wrap items-center justify-end gap-x-6 gap-y-3">
            <Button variant="text" onClick={onBack}>
              {READY.backToGaps}
            </Button>
            <Button onClick={onNext}>{n > 0 ? READY.seeUpdated : READY.seeResume}</Button>
          </div>
        </section>
      </div>
    </div>
  );
}

// One new line: tick + text + "Change". Change opens the edit box in place.
function AddedLine({ card, onSave }: { card: Card; onSave: (line: string) => void }) {
  const related = card.status === "related";
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(card.addedLine ?? "");
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const errorId = `edit-${card.id}-error`;

  // Edit opens: focus the box. Edit closes: focus goes back to "Change".
  useEffect(() => {
    if (editing) boxRef.current?.focus();
    else if (returnFocus.current) {
      returnFocus.current = false;
      changeRef.current?.focus();
    }
  }, [editing]);

  function save() {
    // The user's own words: checked only for empty, one line ≤300 characters, English (CLAUDE.md).
    const problem = checkEditedLine(text);
    if (problem) {
      setError(GAP.editErrors[problem]);
      return;
    }
    onSave(text.replace(/\s+/g, " ").trim());
    setError(null);
    returnFocus.current = true;
    setEditing(false);
  }

  function cancel() {
    setText(card.addedLine ?? "");
    setError(null);
    returnFocus.current = true;
    setEditing(false);
  }

  const tick = <CheckIcon className={`mt-0.5 h-4 w-4 shrink-0 ${related ? "text-related-work" : "text-shown"}`} />;

  if (editing) {
    return (
      <li className="flex gap-3">
        {tick}
        <div className="min-w-0 flex-1">
          <textarea
            ref={boxRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label={READY.editLabel}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            maxLength={400}
            className={`${BOX} ${error ? "border-error" : "border-default"}`}
          />
          <FieldError id={errorId} message={error} />
          <div className="mt-3 flex items-center justify-end gap-4">
            <Button variant="text" onClick={cancel}>
              {READY.cancel}
            </Button>
            <Button onClick={save}>{READY.saveLine}</Button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-start gap-3">
      {tick}
      <p className="min-w-0 flex-1 text-sm leading-5 text-primary">
        {related && <span className="sr-only">{READY.relatedNote}: </span>}
        {card.addedLine}
      </p>
      <button
        ref={changeRef}
        type="button"
        onClick={() => setEditing(true)}
        className="shrink-0 rounded-sm text-sm leading-5 text-secondary underline underline-offset-2 hover:text-primary"
      >
        {READY.change}
        <span className="sr-only">: {card.addedLine}</span>
      </button>
    </li>
  );
}
