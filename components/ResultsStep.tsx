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
import { BOARD, CARD, CHAT, COMING_SOON, IM_DONE, SUMMARY } from "./s4Copy";
import { GAP_BAR, GAP_BOARD } from "./s5Copy";
import GapChat from "./GapChat";
import { useGapLoop } from "./useGapLoop";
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
  S5: the gap loop runs in the same chat, under the S4 messages (GapChat).
  "Build your resume" says "Coming soon" until S6 is built.
*/
type ResultsStepProps = {
  cards: Card[];
  blockers: Blocker[];
  fit: Fit;
  roles: string[]; // the resume's roles, for "Which role should this go under?"
  mock: string; // testing only: the ?mock= scenario, also for the gap loop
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
  roles,
  mock,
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
  // The first messages are said once: they keep the numbers from when the results showed,
  // even while the gap loop changes the counts below them (a chat doesn't rewrite itself).
  const [openingGap] = useState(() => gap ?? groups.notShown[0] ?? null);
  const [firstCounts] = useState(counts);
  const [firstKind] = useState(kind);
  const toastId = useRef(0);
  const focusAfterMove = useRef<string | null>(null);

  function showToast(message: string, action?: ToastData["action"]) {
    setToast({ id: ++toastId.current, message, action });
  }

  // S5: the gap loop. It changes cards only through onCardsChange, so every count stays in step.
  const loop = useGapLoop({ cards, onCardsChange, mock, showToast });
  const allDone = loop.active?.kind === "all_done";
  const showBar = !isDesktop && loop.started; // mobile sticky bar (JPG M4)

  // The arrow on a card or a Not shown row: open that gap in the chat (and close the mobile sheet).
  function openGap(card: Card) {
    setSheetOpen(false);
    loop.startGap(card);
  }
  const gapLinks = { onOpen: openGap, openCard: loop.activeCard };
  const needsEmpty = loop.started ? GAP_BOARD.allReviewed : BOARD.noGaps;

  // "Pick a different gap": desktop → the Needs your input list; mobile → the sheet on that tab.
  function pickDifferent() {
    if (!isDesktop) {
      openSheet("needsInput");
      return;
    }
    const title = document.getElementById("sec-needs");
    title?.focus({ preventScroll: true });
    title?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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
    const c = firstCounts;
    if (firstKind === "all_shown") {
      if (!isDesktop) return CHAT.allShownMobile;
      return (
        <>
          {CHAT.shownBefore}
          {count(CHAT.allShownBold(c.total))}
          {CHAT.allShownAfter}
        </>
      );
    }
    if (firstKind === "few_shown") {
      if (!isDesktop) return CHAT.fewShownMobile;
      return (
        <>
          {CHAT.shownBefore}
          {count(CHAT.shownBold(c.shown, c.total))}
          {CHAT.fewShownAfter}
        </>
      );
    }
    if (!isDesktop) return null;
    return (
      <>
        {CHAT.shownBefore}
        {count(CHAT.shownBold(c.shown, c.total))}
        {CHAT.shownAfter}
      </>
    );
  }
  const message = resultMessage();

  // The question card: words + buttons for each version.
  // Its words are fixed when the results first show (they stay in the chat as said).
  type QuestionButton = { label: string; variant: "primary" | "confirm" | "outline"; onClick: () => void };
  const soon = () => setChatSoon(true); // S6 not built yet
  // "Fill my gaps" / "Start with …": the button's words go in as the user's message, then the first gap opens.
  const begin = (label: string) => () => openingGap && loop.begin(label, cards.find((c) => c.id === openingGap.id) ?? openingGap);
  let question: { text: string; buttons: QuestionButton[] } | null = null;
  if (firstKind === "all_shown") {
    question = { text: CHAT.allShownQuestion, buttons: [{ label: CHAT.buildMyResume, variant: "confirm", onClick: soon }] };
  } else if (firstKind === "few_shown") {
    question = {
      text: CHAT.fewShownQuestion,
      buttons: [
        { label: CHAT.fillMyGaps, variant: "outline", onClick: begin(CHAT.fillMyGaps) },
        { label: CHAT.tryAnotherPost, variant: "primary", onClick: onStartOver },
      ],
    };
  } else if (openingGap && openingGap.status === "needs_input") {
    question = {
      text: CHAT.startQuestion(firstCounts.needsInput, openingGap.requirement),
      buttons: [
        { label: CHAT.pickDifferent, variant: "outline", onClick: pickDifferent },
        { label: CHAT.startWith(openingGap.requirement), variant: "primary", onClick: begin(CHAT.startWith(openingGap.requirement)) },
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
            {question.buttons.map((b) =>
              // Once the gap loop has started, this card is history: same look, no buttons (JPG 4a).
              loop.started ? (
                <span
                  key={b.label}
                  aria-hidden="true"
                  className={`inline-flex h-9 min-w-0 items-center overflow-hidden text-ellipsis whitespace-nowrap rounded-lg text-sm ${
                    b.variant === "outline"
                      ? "shrink-0 border border-default bg-surface px-3 text-primary"
                      : b.variant === "confirm"
                        ? "bg-confirm px-3 font-medium text-white"
                        : "bg-action px-3 font-medium text-white"
                  }`}
                >
                  {b.label}
                </span>
              ) : (
                <Button
                  key={b.label}
                  variant={b.variant}
                  onClick={b.onClick}
                  aria-haspopup={b.onClick === onStartOver ? "dialog" : undefined}
                  className={`min-w-0 overflow-hidden text-ellipsis whitespace-nowrap ${b.variant === "outline" ? "shrink-0 px-3" : ""}`}
                >
                  {b.label}
                </Button>
              ),
            )}
          </div>
          <p role="status" className={chatSoon ? "mt-2 text-right text-sm text-secondary" : ""}>
            {chatSoon ? COMING_SOON : ""}
          </p>
        </div>
      )}

      {/* S5: the gap loop, under the first messages */}
      <GapChat loop={loop} roles={roles} />

      {/* Mobile only, for now: "I'm done" as a text link (desktop has it in the header).
          Dev decides the final place after testing. Gone once every gap is done (JPG 5d). */}
      {!isDesktop && !allShown && !allDone && counts.needsInput + counts.notShown > 0 && (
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
      {/* "Moved to Needs your input…" / "Line added · Undo" (read out by screen readers too).
          Undo stays longer, so there is time to reach it. On mobile it sits above the bar. */}
      <Toast
        toast={toast}
        onClose={() => setToast(null)}
        duration={toast?.action ? 8000 : 5000}
        className={showBar ? "bottom-24 left-4 right-4" : undefined}
      />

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
              allShown={allShown && !loop.started}
              onWrong={handleWrong}
              gap={gapLinks}
              needsEmpty={needsEmpty}
            />
          </div>
        </div>
      ) : (
        <div className={`px-4 pt-[30px] ${showBar ? "pb-32" : "pb-16"}`}>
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
            gap={gapLinks}
            needsEmpty={needsEmpty}
          />
          {/* JPG M4 bar while the loop runs (Dev, E: "Needs input" added) */}
          {showBar && (
            <div className="fixed inset-x-4 bottom-4 z-10 flex items-center justify-between gap-3 rounded-full border border-highlight-line bg-surface bg-gradient-to-b from-surface to-highlight py-2 pl-4 pr-2 shadow-sm">
              {/* Each "Shown 5" stays whole; on a narrow phone the line breaks between them */}
              <p className="min-w-0 text-sm leading-5 text-primary">
                {GAP_BAR.counts(counts.shown, counts.needsInput, counts.notShown)
                  .split(" · ")
                  .map((part, i) => (
                    <span key={part}>
                      {i > 0 && " · "}
                      <span className="whitespace-nowrap">{part}</span>
                    </span>
                  ))}
              </p>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openSheet(counts.needsInput > 0 ? "needsInput" : "shown")}
                className="h-9 shrink-0 rounded-full border border-default bg-surface px-3 text-sm text-primary hover:bg-subtle"
              >
                {GAP_BAR.viewBoard}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
