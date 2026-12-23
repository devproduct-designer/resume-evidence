import { useEffect, useRef, type KeyboardEvent } from "react";
import type { BoardGroups, GroupKey } from "@/lib/ai/board";
import type { StatusCounts } from "@/lib/ai/counts";
import type { Blocker } from "@/lib/ai/types";
import { BlockerFlags, CardList, type GapLinks } from "./ResultsBoard";
import { GROUP_DOT } from "./SummaryCard";
import { CloseIcon } from "./icons";
import { BOARD } from "./s4Copy";

/*
  MOBILE board (Dev's decision #11): a bottom sheet with 3 tabs.
  Only one group shows at a time, so the list stays short.
  Built on the browser's <dialog>: keeps focus inside, closes on Esc,
  and gives focus back to the button that opened it.
  Tabs follow the ARIA tabs pattern: ← → move between tabs, Home / End jump.
  No open/close animation yet (animations only after Dev approves a list).
*/
const TABS: { key: GroupKey; label: string }[] = [
  { key: "needsInput", label: BOARD.needsInputShort }, // "Needs input (n)" fits one line at 375px
  { key: "notShown", label: BOARD.notShown },
  { key: "shown", label: BOARD.shown },
];

type BoardSheetProps = {
  open: boolean;
  tab: GroupKey;
  groups: BoardGroups;
  counts: StatusCounts;
  blockers: Blocker[];
  onTab: (tab: GroupKey) => void;
  onClose: () => void;
  onWrong: (id: string) => void;
  gap?: GapLinks; // S5: opening a gap also closes the sheet (ResultsStep)
  needsEmpty?: string;
};

export default function BoardSheet({
  open,
  tab,
  groups,
  counts,
  blockers,
  onTab,
  onClose,
  onWrong,
  gap,
  needsEmpty = BOARD.noGaps,
}: BoardSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tabRefs = useRef<Record<GroupKey, HTMLButtonElement | null>>({ needsInput: null, notShown: null, shown: null });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      tabRefs.current[tab]?.focus(); // start on the open tab
    }
    if (!open && dialog.open) dialog.close();
    // Only when open changes: switching tabs must not re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Tap or key? The tab's focus ring shows only after a key (globals.css, data-input).
  // Listens on the whole page, because the sheet is opened by a button outside it.
  useEffect(() => {
    const note = (e: Event) => dialogRef.current?.setAttribute("data-input", e.type === "keydown" ? "keys" : "pointer");
    document.addEventListener("pointerdown", note, true);
    document.addEventListener("keydown", note, true);
    return () => {
      document.removeEventListener("pointerdown", note, true);
      document.removeEventListener("keydown", note, true);
    };
  }, []);

  const n: Record<GroupKey, number> = { needsInput: counts.needsInput, notShown: counts.notShown, shown: counts.shown };

  function handleTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    const i = TABS.findIndex((t) => t.key === tab);
    const next =
      e.key === "ArrowRight" ? (i + 1) % TABS.length
      : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length
      : e.key === "Home" ? 0
      : e.key === "End" ? TABS.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    onTab(TABS[next].key);
    tabRefs.current[TABS[next].key]?.focus();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault(); // closed through `open`
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // tap on the dark area above the sheet
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-default bg-surface p-0 text-primary backdrop:bg-scrim"
    >
      <div className="px-4 pb-8 pt-3">
        <div className="flex items-center justify-between">
          <h2 id="sheet-title" className="text-base text-primary">
            {BOARD.sheetTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={BOARD.closeSheet}
            title={BOARD.closeSheet}
            className="-mr-1.5 flex h-11 w-11 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2">
          <BlockerFlags blockers={blockers} />
        </div>

        {/* Tabs: each with its status dot, same colours as the summary bar */}
        <div role="tablist" aria-label={BOARD.sheetTitle} className="mt-4 flex border-b border-default">
          {TABS.map((t) => {
            const selected = t.key === tab;
            return (
              <button
                key={t.key}
                ref={(el) => {
                  tabRefs.current[t.key] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${t.key}`}
                aria-selected={selected}
                aria-controls="board-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => onTab(t.key)}
                onKeyDown={handleTabKey}
                className={`-mb-px flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-1 text-sm leading-5 ${
                  selected ? "border-action text-primary" : "border-transparent text-secondary hover:text-primary"
                }`}
              >
                <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${GROUP_DOT[t.key]}`} />
                <span>
                  {t.label} ({n[t.key]})
                </span>
              </button>
            );
          })}
        </div>

        <div id="board-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={-1} className="mt-4">
          {tab === "needsInput" && <CardList cards={groups.needsInput} empty={needsEmpty} onWrong={onWrong} gap={gap} />}
          {tab === "notShown" && <CardList cards={groups.notShown} empty={BOARD.none} onWrong={onWrong} gap={gap} />}
          {tab === "shown" && (
            <>
              <CardList cards={groups.shown} empty={BOARD.noneShown} onWrong={onWrong} gap={gap} />
              {/* Related work is not Shown (never counted there), so it gets its own heading under it */}
              {groups.related.length > 0 && (
                <section aria-labelledby="sheet-related" className="mt-6">
                  <h3 id="sheet-related" className="mb-3 text-base font-medium uppercase text-primary">
                    {BOARD.related} ({counts.related})
                  </h3>
                  <CardList cards={groups.related} empty={BOARD.none} onWrong={onWrong} gap={gap} />
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
