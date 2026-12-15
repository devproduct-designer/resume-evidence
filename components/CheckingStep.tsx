import { useEffect, useMemo, useRef, useState, type Ref } from "react";
import BotLine from "./BotLine";
import Button from "./Button";
import Logo from "./Logo";
import { QuestionIcon, RetryIcon, StopIcon } from "./icons";
import {
  CHECKING_LABEL,
  CHECK_TIMEOUT_MS,
  ENTER_MS,
  MIN_STEP_VISIBLE_MS,
  PLACEHOLDER_STEP_MS,
  PREVIEW_TIMEOUT_MS,
  STEP_ENTER_DELAY_MS,
  TYPE_MS_PER_LETTER,
  checkingSteps,
  contactQuestion,
  findContactDetails,
  placeholderRequirementCount,
  privacyStep,
} from "./s2s3Copy";
import { useReducedMotion, useReveal } from "./useTypewriter";

export type ContactChoice = "hide" | "keep" | null;

// S3 "Checking": one AI message. Header (icon + "Checking your resume"),
// the steps below it, and the privacy question as the next block.
// The stop icon freezes checking right here (inputs kept, "Check again").
// The pencil on the chip above (StartFlow) is for changing the inputs.
type CheckingStepProps = {
  jobPost: string;
  resumeText: string;
  contactChoice: ContactChoice;
  previewTooLong: boolean; // from ?preview=too-long, for testing
  headingRef?: Ref<HTMLHeadingElement>;
  onContactChoice: (choice: "hide" | "keep") => void;
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// The running step's text, typed letter by letter after the line has slid in.
// Screen readers get the whole line once (sr-only); the typing copy is hidden from them.
// With reduce motion the text is all there at once.
function TypedText({
  text,
  srPrefix,
  delayMs,
  className,
}: {
  text: string;
  srPrefix?: string;
  delayMs: number;
  className: string;
}) {
  const reduced = useReducedMotion();
  const letters = useMemo(() => [...text], [text]);
  const shown = useReveal(letters.length, TYPE_MS_PER_LETTER, delayMs, reduced);
  return (
    <span>
      <span className="sr-only">
        {srPrefix}
        {text}
      </span>
      <span aria-hidden="true" className={className}>
        {letters.slice(0, shown).join("")}
      </span>
    </span>
  );
}

export default function CheckingStep({
  jobPost,
  resumeText,
  contactChoice,
  previewTooLong,
  headingRef,
  onContactChoice,
}: CheckingStepProps) {
  // Progress reported by the (placeholder) AI.
  const [jobPostDone, setJobPostDone] = useState(false);
  const [matchingStepsDone, setMatchingStepsDone] = useState(0); // 0, 1 or 2
  // How many steps show a ✓ on screen. Catches up with the real progress,
  // but each step stays visible at least MIN_STEP_VISIBLE_MS first.
  const [shownDone, setShownDone] = useState(0);
  // Text for screen readers: the step that just finished.
  const [announcement, setAnnouncement] = useState("");
  const [tooLong, setTooLong] = useState(false);
  const [attempt, setAttempt] = useState(0); // goes up on "Try again" / "Check again"
  const [stopped, setStopped] = useState(false); // stop icon pressed: everything freezes
  const retryRef = useRef<HTMLButtonElement>(null);
  const checkAgainRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null); // the privacy card
  const stepShownAt = useRef(0); // when the step now running appeared on screen

  // "Read your resume" happens here, in the browser: we look for a phone number
  // or email. Nothing is sent anywhere, and the resume text is never changed.
  const contacts = useMemo(() => findContactDetails(resumeText), [resumeText]);
  const hasContacts = contacts.phone || contacts.email;

  // The rows: job post, resume, [privacy], matching, grouping.
  // Memoized so the ✓ timer below isn't restarted on every render.
  const steps = useMemo(() => {
    const { before, after } = checkingSteps(placeholderRequirementCount(jobPost));
    return hasContacts ? [...before, privacyStep(contactChoice), ...after] : [...before, ...after];
  }, [jobPost, hasContacts, contactChoice]);
  const privacyIndex = hasContacts ? 2 : -1;
  const matchIndex = hasContacts ? 3 : 2; // first step that may use the resume
  const allDone = shownDone >= steps.length;

  // How many steps are really finished.
  // Job post (AI) → resume (browser, instant) → [privacy answer] → matching steps (AI).
  const finished = !jobPostDone
    ? 0
    : hasContacts
      ? contactChoice === null
        ? 2
        : 3 + matchingStepsDone
      : 2 + matchingStepsDone;

  const waitingForAnswer = hasContacts && contactChoice === null && shownDone === privacyIndex;
  // Matching may start only once the privacy row shows ✓ (or there was no question).
  const matchingAllowed = shownDone >= matchIndex;
  // Work is running: the header icon pulses and the stop icon shows only now.
  const working = !allDone && !waitingForAnswer && !stopped;

  /*
    TODO(AI): PLACEHOLDER for the job-post step. This timer pretends the AI read
    the job post. Replace it with the real call. Send ONLY the job post here,
    never the resume.
  */
  useEffect(() => {
    if (tooLong || stopped) return; // stopped: the cleanup below cancels the timers
    stepShownAt.current = performance.now();
    // Preview mode stalls only on the first try, so "Try again" then works.
    const simulateStall = previewTooLong && attempt === 0;
    let finishedJobPost = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (!simulateStall) {
      timers.push(
        setTimeout(() => {
          finishedJobPost = true;
          setJobPostDone(true);
        }, PLACEHOLDER_STEP_MS),
      );
    }
    // If it isn't finished in time, show "That took too long".
    timers.push(
      setTimeout(
        () => {
          if (!finishedJobPost) setTooLong(true);
        },
        simulateStall ? PREVIEW_TIMEOUT_MS : CHECK_TIMEOUT_MS,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [attempt, tooLong, stopped, previewTooLong]);

  /*
    TODO(AI): PLACEHOLDER for the matching and grouping steps.

    PRIVACY (keep this rule when the real AI is wired):
    - This is the FIRST moment the resume may leave the browser. It runs only
      after the privacy answer (matchingAllowed), never before.
    - If the person chose "Hide while checking", remove the phone number and
      email from the text BEFORE sending it. Put them back in the final resume.
    - Send only the text the person checked in S2 (CLAUDE.md).
  */
  useEffect(() => {
    if (tooLong || stopped || !matchingAllowed) return;
    let finishedMatching = false;
    const timers = [
      setTimeout(() => setMatchingStepsDone(1), PLACEHOLDER_STEP_MS),
      setTimeout(() => {
        finishedMatching = true;
        setMatchingStepsDone(2);
      }, 2 * PLACEHOLDER_STEP_MS),
      setTimeout(() => {
        if (!finishedMatching) setTooLong(true);
      }, CHECK_TIMEOUT_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [matchingAllowed, tooLong, stopped, attempt]);

  // Show the next ✓ once that step is really finished AND it has been on
  // screen for MIN_STEP_VISIBLE_MS. This is the only waiting we add.
  useEffect(() => {
    if (tooLong || stopped || shownDone >= steps.length || finished <= shownDone) return;
    const wait = Math.max(0, stepShownAt.current + MIN_STEP_VISIBLE_MS - performance.now());
    const timer = setTimeout(() => {
      const nextDelay = prefersReducedMotion() ? 0 : STEP_ENTER_DELAY_MS;
      stepShownAt.current = performance.now() + nextDelay; // next step appears after the ✓
      setAnnouncement(`Done: ${steps[shownDone].done}`);
      setShownDone((n) => n + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [finished, shownDone, tooLong, stopped, steps]);

  // When "That took too long" appears, put keyboard focus on the retry button.
  useEffect(() => {
    if (tooLong) retryRef.current?.focus();
  }, [tooLong]);

  // The card (and the button just pressed) disappears, so keep keyboard focus
  // inside the message instead of losing it to the page.
  function handleChoice(choice: "hide" | "keep") {
    onContactChoice(choice);
    document.getElementById("checking-heading")?.focus();
  }

  // Stop icon: freeze right here. Nothing is cleared; the inputs stay as they are.
  // TODO(AI): also cancel the request to the backend here.
  function handleStop() {
    setStopped(true);
  }

  // Keyboard focus moves to the privacy card once it has slid in
  // (instantly with reduce motion). Its buttons are visible by then.
  useEffect(() => {
    if (!waitingForAnswer) return;
    const wait = prefersReducedMotion() ? 0 : STEP_ENTER_DELAY_MS + ENTER_MS;
    const timer = setTimeout(() => cardRef.current?.focus(), wait);
    return () => clearTimeout(timer);
  }, [waitingForAnswer]);

  // Focus "Check again" once it's on screen (the stop icon just disappeared).
  useEffect(() => {
    if (stopped) checkAgainRef.current?.focus();
  }, [stopped]);

  // After "Check again" / "Try again" the pressed button is gone: focus the header.
  useEffect(() => {
    if (attempt > 0) document.getElementById("checking-heading")?.focus();
  }, [attempt]);

  // "Try again" (took too long) and "Check again" (stopped): a fresh check, same inputs.
  function handleRetry() {
    setStopped(false);
    setTooLong(false);
    setJobPostDone(false);
    setMatchingStepsDone(0);
    setShownDone(0);
    setAnnouncement("");
    setAttempt((n) => n + 1);
  }

  // ---------- "That took too long" ----------
  if (tooLong) {
    return (
      <section className="w-full max-w-[480px]">
        <h1 ref={headingRef} tabIndex={-1} className="text-base text-primary focus:outline-none">
          Checking
        </h1>
        <div role="alert">
          <BotLine className="mt-4">
            That took too long. Your job post and resume are still here.
          </BotLine>
        </div>

        {/* Icon-only button: aria-label for screen readers + visible tooltip */}
        <div className="group relative ml-5 mt-2 inline-block">
          <button
            ref={retryRef}
            type="button"
            onClick={handleRetry}
            aria-label="Try again"
            aria-describedby="retry-tooltip"
            className="flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary"
          >
            <RetryIcon className="h-6 w-6" />
          </button>
          <span
            id="retry-tooltip"
            role="tooltip"
            className="pointer-events-none absolute left-1/2 top-full mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-action px-2 py-1 text-sm text-white shadow-md group-focus-within:block group-hover:block"
          >
            Try again
          </span>
        </div>
      </section>
    );
  }

  // ---------- One AI message ----------
  // 560px: wide enough for the longest step on one line. The card stays 480px.
  return (
    <section className="w-full max-w-[560px]">
      {/* Header row: 16px bot icon + small label. The icon pulses while work runs. */}
      <h1
        ref={headingRef}
        id="checking-heading"
        tabIndex={-1}
        className="flex w-fit items-center gap-2 text-sm text-secondary focus:outline-none"
      >
        <span aria-hidden="true" className={`block h-4 w-4 shrink-0 ${working ? "bot-pulse" : ""}`}>
          <Logo className="h-4 w-4 text-shown-accent" />
        </span>
        {CHECKING_LABEL}
      </h1>

      {/* Steps: only the finished ones and the one running. 8px between rows. */}
      <ol className="mt-2 flex flex-col gap-2 text-base">
        {steps.slice(0, Math.min(shownDone + 1, steps.length)).map((step, index) => {
          const done = index < shownDone;
          const waiting = !done && step.waiting && contactChoice === null;
          // Typing starts once the line has slid in (rows after the first also wait for the ✓ above).
          const typeDelay = (index > 0 ? STEP_ENTER_DELAY_MS : 0) + ENTER_MS;
          return (
            <li key={index} className={`flex items-start gap-2 enter-up ${index > 0 ? "enter-after" : ""}`}>
              {/* 20px spot: ✓ when done, → while running or waiting */}
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center"
              >
                {done ? (
                  <span className="tick-pop text-success">✓</span>
                ) : (
                  <span className="text-needs-input">→</span>
                )}
              </span>
              {done ? (
                <span className="text-primary">
                  <span className="sr-only">Done: </span>
                  {step.done}
                </span>
              ) : stopped ? (
                // Stopped: the whole line, no typing, no shimmer.
                <span className="text-secondary">
                  <span className="sr-only">Stopped: </span>
                  {step.active}
                </span>
              ) : (
                // Running: types letter by letter. Waiting for the person: types too,
                // but grey and no shimmer (nothing is working).
                <TypedText
                  text={step.active}
                  srPrefix={waiting ? undefined : "In progress: "}
                  delayMs={typeDelay}
                  className={waiting ? "text-secondary" : "shimmer-text"}
                />
              )}
            </li>
          );
        })}
      </ol>

      {/* Screen readers: each finished step is announced once. Present from the start, empty. */}
      <div role="status" className="sr-only">
        {announcement}
      </div>

      {/* Stop icon: the icon sits 10px below the last row (4px margin + 6px of the
          32px click area around the 20px icon), only while work runs.
          -ml-1.5 lines its centre up with the ✓ / → column. */}
      {working && (
        <div className="group relative -ml-1.5 mt-1 inline-block">
          <button
            type="button"
            onClick={handleStop}
            aria-label="Stop checking"
            className="flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary"
          >
            <StopIcon className="h-5 w-5" />
          </button>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-full z-10 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-action px-2 py-1 text-sm text-white shadow-md group-focus-within:block group-hover:block"
          >
            Stop
          </span>
        </div>
      )}

      {/* Stopped: inputs kept, one button to start a fresh check */}
      <div role="status">
        {stopped && (
          <div className="mt-4 enter-up">
            <p className="text-base text-secondary">
              Stopped. Your job post and resume are still here.
            </p>
            <Button ref={checkAgainRef} onClick={handleRetry} className="mt-3">
              Check again
            </Button>
          </div>
        )}
      </div>

      {/* Privacy question: the next block of the same message (only if a phone or email was found).
          No new step is added while it's open, so nothing above it moves. */}
      {waitingForAnswer && (
        // Card-1: the whole card slides up + fades in at once. role="group" + the
        // question as its name: screen readers read the question once when focus lands here.
        <div
          ref={cardRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="contact-question"
          className="mt-4 max-w-[480px] rounded-xl border border-default bg-surface p-3 enter-up enter-after"
        >
          <p id="contact-question" className="flex gap-2 text-base text-primary">
            <QuestionIcon className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
            <span>{contactQuestion(contacts)}</span>
          </p>
          <p className="mt-2 text-sm leading-5 text-secondary">
            I don&apos;t need them to match your experience. I&apos;ll hide them while
            checking and put them back in your final resume.
          </p>
          <div className="mt-4 flex items-center justify-end gap-5">
            <Button variant="text" onClick={() => handleChoice("keep")}>
              Keep as is
            </Button>
            <Button onClick={() => handleChoice("hide")}>Hide while checking</Button>
          </div>
        </div>
      )}

      {/* Results screen (S4) comes later */}
      <div role="status">
        {allDone && <p className="mt-4 text-base text-secondary enter-up">Results coming soon</p>}
      </div>
    </section>
  );
}
