import { useEffect, useMemo, useRef, useState, type Ref } from "react";
import { sendEvent } from "@/lib/ai/api";
import { countStatuses, firstGap, groupCards, markWrong, resultsKind, type GroupKey } from "@/lib/ai/board";
import type { Blocker, Card, Fit } from "@/lib/ai/types";
import BoardSheet from "./BoardSheet";
import Button from "./Button";
import FlowChip from "./FlowChip";
import Logo from "./Logo";
import ResultsBoard, { blockerWords, FieldNote } from "./ResultsBoard";
import SummaryCard from "./SummaryCard";
import Toast, { type ToastData } from "./Toast";
import { QuestionIcon } from "./icons";
import { CARD, CHAT, COMING_SOON, IM_DONE, SUMMARY } from "./s4Copy";
import { useIsDesktop } from "./useIsDesktop";

/*
  S4 RESULTS. Real stage 2 data, nothing invented.
  Desktop (≥1024px): chat on the left, board on the right (JPG 3a / 4b / 4c).
  Mobile: the chat fills the screen with the summary card; "View board"
  opens a bottom sheet with 3 tabs (Dev's decision #11).
  Three versions of the message (lib/ai/board.ts resultsKind):
  - gaps (3a): "Let's fill the 3 gaps. Start with …?"
  - all_shown (4b): "Nothing to add." + Build my resume
  - few_shown (4c): Shown is 1/4 or less → "This role may not be a close fit."
  Buttons that start the gap loop say "Coming soon" until S5 is built.
*/
type ResultsStepProps = {
  cards: Card[];
  blockers: Blocker[];
  fit: Fit;
  resumeLabel: string;
  headingRef?: Ref<HTMLHeadingElement>;
  onCardsChange: (cards: Card[]) => void;
  onEdit: () => void; // pencil on the chip
  onStartOver: () => void; // 4c "Try another post": the same Start over question
};

export default function ResultsStep({
  cards,
  blockers,
  fit,
  resumeLabel,
  headingRef,
  onCardsChange,
  onEdit,
  onStartOver,
}: ResultsStepProps) {
  const isDesktop = useIsDesktop();
  const counts = countStatuses(cards); // every number on this screen comes from here
  const groups = useMemo(() => groupCards(cards), [cards]);
  const gap = firstGap(cards);
  const kind = resultsKind(counts);
  const allShown = kind === "all_shown";

  // Next-step line in the summary card (v2; 4c from the JPG)
  const nextStep =
    kind === "few_shown"
      ? SUMMARY.nextFewShown
      : allShown || (counts.needsInput === 0 && counts.notShown === 0)
        ? SUMMARY.nextDone
        : gap
          ? SUMMARY.nextGap(gap.requirement, isDesktop)
          : SUMMARY.nextBuild;

  const [chatSoon, setChatSoon] = useState(false); // a chat button was pressed (S5 / S6 not built)
  const [doneSoon, setDoneSoon] = useState(false); // mobile "I'm done" link pressed
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<GroupKey>("needsInput"); // Dev: Needs your input opens first
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastId = useRef(0);
  const focusAfterMove = useRef<string | null>(null);

  function showToast(message: string, action?: ToastData["action"]) {
    setToast({ id: ++toastId.current, message, action });
  }

  // "Not a match?": the card moves to Needs your input, counted anonymously (name only).
  function handleWrong(id: string) {
    const card = cards.find((c) => c.id === id);
    if (!card || card.status !== "shown") return;
    onCardsChange(markWrong(cards, id));
    sendEvent("wrong_match");
    showToast(CARD.movedToNeedsInput);
    focusAfterMove.current = id;
  }

  // After the move, put keyboard focus on the card in its new place.
  // On mobile it left the open tab, so focus goes to the tab's panel instead.
  useEffect(() => {
    const id = focusAfterMove.current;
    if (!id) return;
    focusAfterMove.current = null;
    const target = document.getElementById(`card-${id}`) ?? document.getElementById("board-panel");
    target?.focus();
  }, [cards]);

  function openSheet(tab: GroupKey) {
    setSheetTab(tab);
    setSheetOpen(true);
  }

  // "7 of the 12" stays on one line.
  const count = (text: string) => <strong className="whitespace-nowrap font-semibold">{text}</strong>;

  // The first message. On mobile the summary card right above already says
  // "X of Y", so only the part after it is kept (Dev).
  function resultMessage() {
    if (allShown) {
      if (!isDesktop) return CHAT.allShownMobile;
      return (
        <>
          {CHAT.shownBefore}
          {count(CHAT.allShownBold(counts.total))}
          {CHAT.allShownAfter}
        </>
      );
    }
    if (kind === "few_shown") {
      if (!isDesktop) return CHAT.fewShownMobile;
      return (
        <>
          {CHAT.shownBefore}
          {count(CHAT.shownBold(counts.shown, counts.total))}
          {CHAT.fewShownAfter}
        </>
      );
    }
    if (!isDesktop) return null;
    return (
      <>
        {CHAT.shownBefore}
        {count(CHAT.shownBold(counts.shown, counts.total))}
        {CHAT.shownAfter}
      </>
    );
  }
  const message = resultMessage();

  // The question card: words + buttons for each version.
  type QuestionButton = { label: string; variant: "primary" | "confirm" | "outline"; onClick: () => void };
  const soon = () => setChatSoon(true);
  let question: { text: string; buttons: QuestionButton[] } | null = null;
  if (allShown) {
    question = { text: CHAT.allShownQuestion, buttons: [{ label: CHAT.buildMyResume, variant: "confirm", onClick: soon }] };
  } else if (kind === "few_shown") {
    question = {
      text: CHAT.fewShownQuestion,
      buttons: [
        { label: CHAT.fillMyGaps, variant: "outline", onClick: soon },
        { label: CHAT.tryAnotherPost, variant: "primary", onClick: onStartOver },
      ],
    };
  } else if (gap) {
    question = {
      text: CHAT.startQuestion(counts.needsInput, gap.requirement),
      buttons: [
        { label: CHAT.pickDifferent, variant: "outline", onClick: soon },
        { label: CHAT.startWith(gap.requirement), variant: "primary", onClick: soon },
      ],
    };
  }

  const chat = (
    <div className="flex flex-col">
      <FlowChip resumeLabel={resumeLabel} onEdit={onEdit} />

      {/* Mobile: the field note sits at the top of the chat (on desktop: top of the board) */}
      {!isDesktop && fit.showFieldNote && (
        <div className="mt-8">
          <FieldNote />
        </div>
      )}

      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-10 flex items-center gap-2 text-base text-secondary focus:outline-none lg:mt-20"
      >
        <Logo className="h-5 w-5 shrink-0 text-shown-accent" />
        {CHAT.label}
      </h1>

      {/* Mobile: the summary score card is part of the chat */}
      {!isDesktop && (
        <div className="mt-4">
          <SummaryCard
            counts={counts}
            nextStep={nextStep}
            onPickGroup={openSheet}
            onViewBoard={() => openSheet("needsInput")}
          />
        </div>
      )}

      {message && <p className="mt-4 text-base leading-6 text-primary">{message}</p>}

      {blockers.map((b, i) => (
        <p key={i} className="mt-4 text-base leading-6 text-primary">
          <strong className="font-semibold">{CHAT.notePrefix}</strong>
          {CHAT.note(blockerWords(b))}
        </p>
      ))}

      {/* The question card (same look as the S3 privacy card) */}
      {question && (
        <div className="mt-4 max-w-[480px] rounded-xl border border-default bg-surface p-3">
          <p className="flex gap-2 text-base text-primary">
            <QuestionIcon className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
            <span>{question.text}</span>
          </p>
          {/* Buttons always on ONE line (Dev). A long "Start with …" shortens with "…";
              screen readers still hear the whole name. */}
          <div className="mt-3 flex items-center justify-end gap-2">
            {question.buttons.map((b) => (
              <Button
                key={b.label}
                variant={b.variant}
                onClick={b.onClick}
                aria-haspopup={b.onClick === onStartOver ? "dialog" : undefined}
                className={`min-w-0 overflow-hidden text-ellipsis whitespace-nowrap ${b.variant === "outline" ? "shrink-0 px-3" : ""}`}
              >
                {b.label}
              </Button>
            ))}
          </div>
          <p role="status" className={chatSoon ? "mt-2 text-right text-sm text-secondary" : ""}>
            {chatSoon ? COMING_SOON : ""}
          </p>
        </div>
      )}

      {/* Mobile only, for now: "I'm done" as a text link (desktop has it in the header).
          Dev decides the final place after testing. */}
      {!isDesktop && !allShown && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setDoneSoon(true)}
            className="rounded-sm text-base text-primary underline underline-offset-2"
          >
            {IM_DONE}
          </button>
          <p role="status" className={doneSoon ? "mt-1 text-sm text-secondary" : ""}>
            {doneSoon ? COMING_SOON : ""}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* "Moved to Needs your input. I'll ask you about it." (read out by screen readers too) */}
      <Toast toast={toast} onClose={() => setToast(null)} duration={5000} />

      {isDesktop ? (
        <div className="grid flex-1 grid-cols-2">
          <div className="border-r border-default px-10 pb-16 pt-[30px]">{chat}</div>
          <div className="bg-surface px-7 pb-16 pt-[30px]">
            <ResultsBoard
              groups={groups}
              counts={counts}
              nextStep={nextStep}
              blockers={blockers}
              showFieldNote={fit.showFieldNote}
              allShown={allShown}
              onWrong={handleWrong}
            />
          </div>
        </div>
      ) : (
        <div className="px-4 pb-16 pt-[30px]">
          {chat}
          <BoardSheet
            open={sheetOpen}
            tab={sheetTab}
            groups={groups}
            counts={counts}
            blockers={blockers}
            onTab={setSheetTab}
            onClose={() => setSheetOpen(false)}
            onWrong={handleWrong}
          />
        </div>
      )}
    </>
  );
}
