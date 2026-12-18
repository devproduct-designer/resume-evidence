import { useCallback, useEffect, useRef, useState } from "react";
import { CheckError, fetchDraft, fetchGapQuestions, sendEvent } from "@/lib/ai/api";
import { checkEditedLine } from "@/lib/ai/draftGuard";
import { acceptLine, addedCounts, declineGap, gapPosition, isCheckpoint, nextGap, undoLine } from "@/lib/ai/gapLoop";
import { fallbackQuestions } from "@/lib/ai/gapQuestions";
import { countStatuses } from "@/lib/ai/counts";
import type { Card, CardStatus, GapPath, GapQuestions } from "@/lib/ai/types";
import type { ToastData } from "./Toast";
import { GAP } from "./s5Copy";

/*
  THE GAP LOOP (S5), as a React hook.
  New concept: a hook is a function that keeps state for a component.
  Example: useState(0) keeps a number; this hook keeps the whole chat of the loop.

  Two kinds of state:
  - entries: what already happened in the chat (frozen, read-only)
  - active:  the one thing the user is answering right now (buttons work)
  Cards only change through the tested functions in lib/ai/gapLoop.ts, so the
  board, the counts and the chat always agree.
*/

// ---------- What the chat shows ----------

export type EntryBody =
  | { kind: "label"; text: string } // "Gap 1 of 3: Tableau"
  // A question with its buttons, after the user picked one (picked button is black)
  | { kind: "ask"; text: string; bold?: string; from?: string; options: string[]; picked: string }
  | { kind: "user"; text: string } // the user's answer, on the right
  | { kind: "bot"; text: string; sub?: string } // a short message card
  | { kind: "asked"; label: string; questions: string[] } // follow-up questions that were answered
  | { kind: "line"; line: string; answers: string[] }; // the accepted line (underlined words = the user's)
// gapKey: set on the quick-reply question + the person's pick, so "Change answer" can take them back out.
export type ChatEntry = EntryBody & { key: string; gapKey?: string };

export type FormPath = GapPath; // used = follow-ups, similar = similar work, other = own words

// The step of the gap being answered
export type GapStep =
  | { name: "loading" } // questions on their way
  | { name: "choice"; focusFirst?: boolean } // the 4 quick replies (focusFirst: after "Change answer")
  | { name: "form"; path: FormPath; values?: string[]; role?: string; error?: string; expired?: boolean }
  | { name: "havent" } // "Have you done any similar work…?"
  | { name: "declined" } // "Okay, I won't add it…" + Continue
  | { name: "drafting"; path: FormPath; values: string[]; role: string }
  | {
      name: "draft";
      path: FormPath;
      values: string[]; // the user's answers (kept for "Cancel" after a failed draft)
      role: string;
      line: string;
      leftOut: string[];
      status: "shown" | "related";
      sources: string[]; // the user's words, for the underline
      editing: boolean;
      needsEdit: boolean; // no checked line: the user writes it (Dev's fallback, step 4)
      editError?: string;
    };

export type ActiveGap = {
  kind: "gap";
  key: string;
  cardId: string;
  requirement: string;
  jobPostLine: string;
  origin: CardStatus; // where the card was when the gap opened (Undo puts it back there)
  questions: GapQuestions | null;
  step: GapStep;
};
export type Active = ActiveGap | { kind: "checkpoint"; key: string; done: number; left: number } | { kind: "all_done"; key: string; done: number };

// The questions each form asks (sent with the answers, and frozen in the chat).
export function questionsFor(gap: ActiveGap, path: FormPath): string[] {
  const q = gap.questions;
  if (!q) return [];
  return path === "used" ? q.followUps : path === "similar" ? [q.similarQuestion] : [GAP.otherQuestion];
}

export const formLabel = (path: FormPath) => (path === "used" ? GAP.followUpLabel : GAP.similarLabel);

// The first question of a gap, frozen with the reply the user picked.
function askBody(gap: ActiveGap, picked: string): EntryBody {
  return {
    kind: "ask",
    text: gap.questions?.question ?? "",
    bold: gap.requirement,
    from: gap.jobPostLine,
    options: Object.values(GAP.replies),
    picked,
  };
}

/*
  What a sent form leaves in the chat: the questions (or, for "Type something
  else", the first question with that reply picked) and the user's answer.
  Shown frozen while the line is drafted, then kept in the chat.
*/
export function answeredBodies(gap: ActiveGap, path: FormPath, values: string[]): EntryBody[] {
  const text = values.map((v) => v.trim()).filter(Boolean).join("\n");
  const asked: EntryBody =
    path === "other" ? askBody(gap, GAP.replies.other) : { kind: "asked", label: formLabel(path), questions: questionsFor(gap, path) };
  return [asked, { kind: "user", text }];
}

type Options = {
  cards: Card[];
  onCardsChange: (cards: Card[]) => void;
  checkId: string; // this check's ID: every gap-chat request sends it
  mock: string;
  showToast: (message: string, action?: ToastData["action"]) => void;
  onNewCheck: () => void; // "Start a new check" after the check expired: same job post and resume
};

export function useGapLoop({ cards, onCardsChange, mock, checkId, showToast, onNewCheck }: Options) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [active, setActive] = useState<Active | null>(null);

  // Refs: always the LATEST value, also inside a toast's Undo that runs later.
  const cardsRef = useRef(cards);
  const doneRef = useRef<string[]>([]); // Needs-your-input gaps finished in this loop
  const activeRef = useRef(active);
  useEffect(() => {
    cardsRef.current = cards;
    activeRef.current = active;
  });

  const keyCount = useRef(0);
  const newKey = () => `g${++keyCount.current}`;
  const push = useCallback((...bodies: EntryBody[]) => {
    setEntries((prev) => [...prev, ...bodies.map((b) => ({ ...b, key: `g${++keyCount.current}` }))]);
  }, []);
  // Same, marked as this gap's pick (removed again by "Change answer").
  const pushPick = useCallback((gapKey: string, ...bodies: EntryBody[]) => {
    setEntries((prev) => [...prev, ...bodies.map((b) => ({ ...b, key: `g${++keyCount.current}`, gapKey }))]);
  }, []);

  // Questions: asked once per gap, kept here; the next gap's are fetched early.
  const questionCache = useRef(new Map<string, Promise<GapQuestions>>());
  const loadQuestions = useCallback(
    (card: Card) => {
      let pending = questionCache.current.get(card.id);
      if (!pending) {
        pending = fetchGapQuestions(card.requirement, card.jobPostLine, checkId, mock, new AbortController().signal)
          .then((r) => r.questions)
          .catch(() => fallbackQuestions(card.requirement)); // never blocks the loop
        questionCache.current.set(card.id, pending);
      }
      return pending;
    },
    [mock, checkId],
  );

  const firstFilledSent = useRef(false); // gap_filled_first: sent once per check (a new check = a new loop)
  const draftAbort = useRef<AbortController | null>(null);
  useEffect(() => () => draftAbort.current?.abort(), []); // leaving the screen stops a draft

  // Change the step of the open gap (ignored if another gap opened meanwhile).
  const setStep = (gapKey: string, step: GapStep) =>
    setActive((a) => (a?.kind === "gap" && a.key === gapKey ? { ...a, step } : a));

  // ---------- Opening a gap ----------

  const startGap = useCallback(
    (card: Card, latest?: Card[]) => {
      const current = activeRef.current;
      if (current?.kind === "gap" && current.cardId === card.id) return; // already open
      draftAbort.current?.abort();

      const cardsNow = latest ?? cardsRef.current; // latest: cards just changed, not yet rendered
      const label =
        card.status === "needs_input"
          ? (() => {
              const { n, of } = gapPosition(cardsNow, doneRef.current.length);
              return GAP.label(n, of, card.requirement);
            })()
          : card.requirement; // a Not shown card: just its name (Dev, G)
      push({ kind: "label", text: label });

      const key = newKey();
      setActive({
        kind: "gap",
        key,
        cardId: card.id,
        requirement: card.requirement,
        jobPostLine: card.jobPostLine,
        origin: card.status,
        questions: null,
        step: { name: "loading" },
      });
      loadQuestions(card).then((questions) =>
        setActive((a) => (a?.kind === "gap" && a.key === key ? { ...a, questions, step: { name: "choice" } } : a)),
      );
      const next = nextGap(cardsNow, card.id);
      if (next) loadQuestions(next); // ready before it's needed
    },
    [loadQuestions, push],
  );

  // After a gap: the next one, the checkpoint, or the end.
  const advance = useCallback(
    (cardsNow: Card[]) => {
      const done = doneRef.current.length;
      const next = nextGap(cardsNow);
      // The end card counts Needs-your-input gaps; with none answered (only a Not shown card), there's nothing to sum up.
      if (!next) setActive(done > 0 ? { kind: "all_done", key: newKey(), done } : null);
      else if (isCheckpoint(done, cardsNow)) {
        setActive({ kind: "checkpoint", key: newKey(), done, left: countStatuses(cardsNow).needsInput });
      } else startGap(next, cardsNow);
    },
    [startGap],
  );

  // A Needs-your-input gap counts as done once it's answered (for "Gap 2 of 3" and the checkpoint).
  function markDone(gap: ActiveGap) {
    if (gap.origin === "needs_input" && !doneRef.current.includes(gap.cardId)) doneRef.current = [...doneRef.current, gap.cardId];
  }

  // "Not a match?" or Undo after the end card: a gap is back, so carry on.
  useEffect(() => {
    if (active?.kind === "all_done" && nextGap(cards)) startGap(nextGap(cards)!);
  }, [active, cards, startGap]);

  // ---------- The open gap's actions ----------

  const gap = active?.kind === "gap" ? active : null;

  function pickReply(reply: keyof typeof GAP.replies) {
    if (!gap?.questions) return;
    // JPG 5a: "Type something else" keeps the question card open, with a box inside it.
    if (reply === "other") {
      setStep(gap.key, { name: "form", path: "other" });
      return;
    }
    pushPick(gap.key, askBody(gap, GAP.replies[reply]), { kind: "user", text: GAP.replies[reply] });
    setStep(gap.key, reply === "havent" ? { name: "havent" } : { name: "form", path: reply });
  }

  /*
    Pencil "Change answer" (Dev, 3b): back to the same gap's 4 quick replies.
    The pick (and "Yes, similar work") leave the chat, anything typed in the
    boxes is cleared, a running draft is stopped. Focus goes to the first option.
    Only while the gap is still open: not once it's declined or its line is added.
  */
  function changeAnswer() {
    if (!gap || !canChangeAnswer(gap.step)) return;
    draftAbort.current?.abort();
    setEntries((prev) => prev.filter((e) => e.gapKey !== gap.key));
    setStep(gap.key, { name: "choice", focusFirst: true });
  }

  function haventYes() {
    if (!gap) return;
    pushPick(gap.key, { kind: "ask", text: GAP.haventQuestion, options: [GAP.yesSimilar, GAP.no], picked: GAP.yesSimilar }, { kind: "user", text: GAP.yesSimilar });
    setStep(gap.key, { name: "form", path: "similar" });
  }

  function haventNo() {
    if (!gap) return;
    push({ kind: "ask", text: GAP.haventQuestion, options: [GAP.yesSimilar, GAP.no], picked: GAP.no }, { kind: "user", text: GAP.no });
    onCardsChange(declineGap(cardsRef.current, gap.cardId)); // stays / becomes Not shown, nothing added
    markDone(gap);
    setStep(gap.key, { name: "declined" });
  }

  function declinedContinue() {
    if (!gap) return;
    push({ kind: "bot", text: GAP.declined, sub: GAP.declinedSub });
    advance(cardsRef.current);
  }

  const formQuestions = (path: FormPath) => (gap ? questionsFor(gap, path) : []);

  function submitForm(path: FormPath, values: string[], role: string) {
    if (!gap) return;
    const questions = formQuestions(path);
    const qa = questions.map((question, i) => ({ question, answer: values[i] ?? "" }));
    const answers = values.map((v) => v.trim()).filter(Boolean);
    const answered = answeredBodies(gap, path, values);
    const key = gap.key;
    const cardId = gap.cardId;
    setStep(key, { name: "drafting", path, values, role });

    draftAbort.current?.abort();
    const controller = new AbortController();
    draftAbort.current = controller;
    fetchDraft(gap.requirement, path, qa, checkId, mock, controller.signal)
      .then(({ result }) => {
        if (controller.signal.aborted) return;
        // The questions and the answer stay "open" (shown above the draft) until the line is
        // accepted or the gap is declined: Cancel can still take the user back to their answers.
        if (result.outcome === "declined") {
          push(...answered);
          onCardsChange(declineGap(cardsRef.current, cardId));
          markDone(gap);
          setStep(key, { name: "declined" });
          return;
        }
        // Too little to write from, or the AI wrote nothing: ask for more, answers kept in the boxes.
        if (result.outcome === "need_more") {
          setStep(key, { name: "form", path, values, role, error: GAP.errors.tellMore });
          return;
        }
        const base = { name: "draft" as const, path, values, role, sources: answers, editing: false };
        if (result.outcome === "needs_edit") {
          // No checked line: the edit box opens, empty. Unsure → the lower status for own words.
          setStep(key, { ...base, line: "", leftOut: [], status: path === "used" ? "shown" : "related", editing: true, needsEdit: true });
        } else {
          setStep(key, { ...base, line: result.line, leftOut: result.leftOut, status: result.status, needsEdit: false });
        }
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        const kind = failure instanceof CheckError ? failure.kind : null;
        // The check expired (2h unused): the form shows "Start a new check" (answers kept).
        if (kind === "check_expired") {
          setStep(key, { name: "form", path, values, role, expired: true });
          return;
        }
        // 30 gap-chat requests used in this check: say so (answers kept). Else the usual message.
        const error = kind === "gap_limit" ? GAP.errors.gapLimit : GAP.errors.draftFailed;
        setStep(key, { name: "form", path, values, role, error });
      });
  }

  // Stop icon on the loader: back to the form, answers kept.
  function stopDrafting() {
    if (gap?.step.name !== "drafting") return;
    draftAbort.current?.abort();
    const { path, values, role } = gap.step;
    setStep(gap.key, { name: "form", path, values, role });
  }

  // ---------- The draft ----------

  function accept() {
    if (gap?.step.name !== "draft" || !gap.step.line) return;
    const { line, status, role, sources } = gap.step;
    const updated = acceptLine(cardsRef.current, gap.cardId, { line, status, role });
    onCardsChange(updated);
    push(...answeredBodies(gap, gap.step.path, gap.step.values), { kind: "line", line, answers: sources });
    markDone(gap);
    // Anonymous count: the first line added in this check (the server counts it once per check).
    if (!firstFilledSent.current) {
      firstFilledSent.current = true;
      sendEvent("gap_filled_first", checkId);
    }

    // Toast "Line added · Undo": the line goes, the card goes back where it was.
    const { cardId, origin } = gap;
    showToast(GAP.lineAdded, {
      label: GAP.undo,
      onClick: () => {
        onCardsChange(undoLine(cardsRef.current, cardId, origin));
        doneRef.current = doneRef.current.filter((id) => id !== cardId);
        showToast(GAP.lineRemoved);
      },
    });
    advance(updated);
  }

  function change() {
    if (gap?.step.name === "draft") setStep(gap.key, { ...gap.step, editing: true, editError: undefined });
  }

  function saveEdit(text: string) {
    if (gap?.step.name !== "draft") return;
    const problem = checkEditedLine(text);
    if (problem) {
      setStep(gap.key, { ...gap.step, editError: GAP.editErrors[problem] });
      return;
    }
    const line = text.replace(/\s+/g, " ").trim();
    // The edit is the user's own words (Dev, D), so it counts for the underline too.
    setStep(gap.key, { ...gap.step, line, sources: [...gap.step.sources, line], leftOut: [], editing: false, needsEdit: false, editError: undefined });
  }

  function cancelEdit() {
    if (gap?.step.name !== "draft") return;
    const s = gap.step;
    // No line to go back to (the draft failed): back to the answers instead.
    if (s.needsEdit || !s.line) setStep(gap.key, { name: "form", path: s.path, values: s.values, role: s.role });
    else setStep(gap.key, { ...s, editing: false, editError: undefined });
  }

  // ---------- Checkpoint ----------

  function checkpointContinue() {
    if (active?.kind !== "checkpoint") return;
    push(
      { kind: "ask", text: GAP.checkpoint(active.done, active.left), options: [GAP.continue, GAP.buildYourResume], picked: GAP.continue },
      { kind: "user", text: GAP.continue },
    );
    const next = nextGap(cardsRef.current);
    if (next) startGap(next);
  }

  // "Start with Tableau" / "Fill my gaps" in the S4 card: the user's words, then the first gap.
  function begin(userText: string, card: Card) {
    push({ kind: "user", text: userText });
    startGap(card);
  }

  return {
    entries,
    active,
    started: entries.length > 0 || active !== null,
    added: addedCounts(cards), // for the end card (JPG 5d)
    // The card that is open in the chat, for the board ("Answering in chat" / "Editing in chat")
    activeCard: gap ? { id: gap.cardId, editing: gap.step.name === "draft" && gap.step.editing } : null,
    begin,
    startGap,
    pickReply,
    haventYes,
    haventNo,
    declinedContinue,
    formQuestions,
    submitForm,
    stopDrafting,
    accept,
    change,
    saveEdit,
    cancelEdit,
    checkpointContinue,
    changeAnswer,
    newCheck: onNewCheck,
  };
}

export type GapLoop = ReturnType<typeof useGapLoop>;

// "Change answer" shows while a pick can still be changed: after a quick reply, before the gap is finished.
export function canChangeAnswer(step: GapStep): boolean {
  return step.name === "form" || step.name === "havent" || step.name === "drafting" || step.name === "draft";
}
