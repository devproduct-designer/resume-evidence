import { useEffect, useMemo, useRef, useState, type Ref } from "react";
import { CheckError, fetchMatches, fetchRequirements } from "@/lib/ai/api";
import { countStatuses, orderGaps } from "@/lib/ai/counts";
import { MAX_JOB_POST_CHARS, MAX_RESUME_CHARS } from "@/lib/ai/limits";
import { checkJobPost, isSampleResume } from "./s1Copy";
import FieldError from "./FieldError";
import type { Blocker, Card, ErrorKind, Fit, Place, Requirement } from "@/lib/ai/types";
import BotLine from "./BotLine";
import Button from "./Button";
import Logo from "./Logo";
import { CheckIcon, QuestionIcon, RetryIcon, StopIcon } from "./icons";
import {
  CHECKING_LABEL,
  CHECK_TIMEOUT_MS,
  ENTER_MS,
  MIN_STEP_VISIBLE_MS,
  MOCK_SLOW_TIMEOUT_MS,
  STEP_ENTER_DELAY_MS,
  TYPE_MS_PER_LETTER,
  JOB_POST_TOO_LONG,
  LIMIT_COPY,
  CHECK_EXPIRED_COPY,
  RESUME_TOO_LONG,
  S2_ERRORS,
  X1_COPY,
  X1_UNEXPECTED_COPY,
  checkingSteps,
  contactQuestion,
  findContactDetails,
  hideContactDetails,
  privacyStep,
} from "./s2s3Copy";
import { useReducedMotion, useReveal } from "./useTypewriter";

export type ContactChoice = "hide" | "keep" | null;

// S3 "Checking": one AI message. Header (icon + "Checking your resume"),
// the steps below it, and the privacy question as the next block.
// The steps follow the two real AI stages (lib/ai): requirements, then matching.
// The stop icon cancels the request and freezes right here (inputs kept, "Check again").
// The pencil on the chip above (StartFlow) is for changing the inputs.
type CheckingStepProps = {
  jobPost: string;
  resumeText: string;
  contactChoice: ContactChoice;
  mock: string; // from ?mock=… in the address: picks a saved AI answer (testing only)
  headingRef?: Ref<HTMLHeadingElement>;
  onContactChoice: (choice: "hide" | "keep") => void;
  onJobPostChange: (jobPost: string) => void; // the job post was shortened in place
  onResumeChange: (resumeText: string) => void; // the resume was shortened in place
  onDone: (results: CheckResults) => void; // every step has its ✓: show the results (S4)
  onCheckMode?: (demo: boolean) => void; // stage 1 said: demo (the sample) or live
  onTrySample: () => void; // limit / demo-only screen: put the sample in both boxes
};

// What S4 needs from the two stages.
// roles / projects: places for new lines (S5 buttons, S6 placement). Checked resume text.
// checkId: this check's ID from stage 1; the gap chat sends it with every request.
export type CheckResults = { cards: Card[]; blockers: Blocker[]; fit: Fit; roles: Place[]; projects: Place[]; checkId: string };

// The last ✓ stays on screen this long before the results replace the steps.
const RESULTS_PAUSE_MS = 600;

/*
  Job post over 40,000 / resume over 30,000 characters: its own message, in
  place (not X1). That text is editable right here; the other one is kept.
  Nothing is sent until it is short enough.
*/
function TooLongInput({
  id,
  label,
  value,
  tooLongMessage,
  maxChars,
  check,
  mono,
  headingRef,
  onCheck,
}: {
  id: string;
  label: string;
  value: string;
  tooLongMessage: string;
  maxChars: number;
  check: (text: string) => string | null; // the normal checks (empty, too short…)
  mono?: boolean; // resume text: same small monospace look as the S2 review box
  headingRef?: Ref<HTMLHeadingElement>;
  onCheck: (text: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string>(tooLongMessage);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  // Focus the box so the person can start trimming straight away.
  useEffect(() => {
    boxRef.current?.focus();
  }, []);

  function handleCheck() {
    const text = draft.trim();
    // Still too long → same message. Otherwise the normal checks.
    const problem = text.length > maxChars ? tooLongMessage : check(text);
    setError(problem ?? "");
    if (problem) {
      boxRef.current?.focus();
      return;
    }
    onCheck(text);
  }

  const look = mono ? "px-3 font-mono text-[11px] leading-[14px]" : "px-3 text-sm";
  return (
    <section className="w-full max-w-[456px]">
      <h1 ref={headingRef} tabIndex={-1} className="text-base text-primary focus:outline-none">
        Checking
      </h1>
      <label htmlFor={id} className="mt-4 block text-sm text-secondary">
        {label}
      </label>
      <textarea
        ref={boxRef}
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={mono ? false : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-2 block h-[170px] w-full resize-none rounded-lg border bg-surface py-3 text-primary ${look} ${
          error ? "border-error" : "border-default"
        }`}
      />
      <FieldError id={`${id}-error`} message={error || null} />
      <div className="mt-4 flex justify-end">
        <Button onClick={handleCheck}>Looks good, check</Button>
      </div>
    </section>
  );
}

// Turns any failure into what the person sees. Unknown problems are "unexpected" (never "busy").
function errorKind(error: unknown): ErrorKind {
  return error instanceof CheckError ? error.kind : "unexpected";
}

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
  mock,
  headingRef,
  onContactChoice,
  onJobPostChange,
  onResumeChange,
  onDone,
  onCheckMode,
  onTrySample,
}: CheckingStepProps) {
  // This check's ID (stage 1 answer). Stage 2 and the gap chat need it.
  const [checkId, setCheckId] = useState<string | null>(null);
  // Results of the two real AI stages (null = not finished yet).
  const [requirements, setRequirements] = useState<Requirement[] | null>(null); // stage 1
  const [cards, setCards] = useState<Card[] | null>(null); // stage 2
  const [blockers, setBlockers] = useState<Blocker[]>([]); // stage 1: location, work authorisation, level
  const [fit, setFit] = useState<Fit | null>(null); // stage 2: does the resume fit this kind of job?
  const [places, setPlaces] = useState<{ roles: Place[]; projects: Place[] }>({ roles: [], projects: [] }); // stage 2 (S5, S6)
  const [, setGapOrder] = useState<string[] | null>(null); // for the gap loop (S5, later)
  // How many steps show a ✓ on screen. Catches up with the real progress,
  // but each step stays visible at least MIN_STEP_VISIBLE_MS first.
  const [shownDone, setShownDone] = useState(0);
  // Text for screen readers: the step that just finished.
  const [announcement, setAnnouncement] = useState("");
  // What went wrong: "timeout" → "That took too long"; anything else → X1.
  const [error, setError] = useState<ErrorKind | null>(null);
  const tooLong = error === "timeout";
  const [attempt, setAttempt] = useState(0); // goes up on "Try again" / "Check again"
  // Testing: the saved answer from ?mock=… is used on the first try only,
  // so "Try again" then works normally.
  const mockNow = attempt === 0 ? mock : "";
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
  // The job-post row uses the REAL number of requirements (after the never-invent guard).
  // Memoized so the ✓ timer below isn't restarted on every render.
  const requirementCount = requirements?.length ?? 0;
  const steps = useMemo(() => {
    const { before, after } = checkingSteps(requirementCount);
    return hasContacts ? [...before, privacyStep(contactChoice), ...after] : [...before, ...after];
  }, [requirementCount, hasContacts, contactChoice]);
  const privacyIndex = hasContacts ? 2 : -1;
  const matchIndex = hasContacts ? 3 : 2; // first step that may use the resume
  const allDone = shownDone >= steps.length;

  // How many steps are really finished.
  // Job post (stage 1) → resume (browser, instant) → [privacy answer] →
  // matching (stage 2) → grouping (our own code, instant once matching is back).
  const matchingStepsDone = cards ? 2 : 0;
  const finished =
    requirements === null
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
    STAGE 1: requirements. Sends ONLY the job post, never the resume.
    Stop / leaving / "Check again" abort the request (the cleanup below), and the
    server passes that on, so the AI call is cancelled too.
  */
  const hasRequirements = requirements !== null;
  // Over 40,000 characters: checked here first, so nothing is sent at all.
  // The server checks again (too_large) in case this check is ever skipped.
  const jobPostTooLong =
    jobPost.length > MAX_JOB_POST_CHARS || (error === "too_large" && !hasRequirements);
  // Same for the resume (30,000). Checked before stage 1 too, so the job post
  // isn't sent for a check that can't finish.
  const resumeTooLong =
    !jobPostTooLong &&
    (resumeText.length > MAX_RESUME_CHARS || (error === "too_large" && hasRequirements));
  useEffect(() => {
    if (stopped || error || hasRequirements || jobPostTooLong || resumeTooLong) return;
    stepShownAt.current = performance.now();
    const controller = new AbortController();
    // If it isn't finished in time, cancel it and show "That took too long".
    const limit = setTimeout(
      () => {
        controller.abort();
        setError("timeout");
      },
      mockNow === "slow" ? MOCK_SLOW_TIMEOUT_MS : CHECK_TIMEOUT_MS,
    );
    // Only "the resume is the sample: yes/no" goes with stage 1, never the resume.
    fetchRequirements(jobPost, isSampleResume(resumeText), mockNow, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setCheckId(result.checkId);
        onCheckMode?.(result.demo);
        setBlockers(result.blockers);
        setRequirements(result.requirements);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorKind(failure)); // aborted on purpose: ignore
      })
      .finally(() => clearTimeout(limit));
    return () => {
      clearTimeout(limit);
      controller.abort();
    };
    // resumeText / onCheckMode: left out on purpose. Changing them never restarts stage 1.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, stopped, error, hasRequirements, jobPostTooLong, resumeTooLong, jobPost, mockNow]);

  /*
    STAGE 2: matching.
    PRIVACY:
    - This is the FIRST moment the resume leaves the browser. It runs only
      after the privacy answer (matchingAllowed), never before.
    - "Hide while checking": phone and email are replaced by [hidden] HERE,
      before sending. The person's own text is not changed (final resume keeps them).
    - Only the text the person checked in S2 is sent (resumeText).
  */
  const hasCards = cards !== null;
  useEffect(() => {
    if (stopped || error || hasCards || !matchingAllowed || !requirements || !checkId) return;
    const resumeToSend = contactChoice === "hide" ? hideContactDetails(resumeText) : resumeText;
    const controller = new AbortController();
    const limit = setTimeout(
      () => {
        controller.abort();
        setError("timeout");
      },
      mockNow === "match-slow" ? MOCK_SLOW_TIMEOUT_MS : CHECK_TIMEOUT_MS,
    );
    fetchMatches(resumeToSend, requirements, checkId, mockNow, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        countStatuses(result.cards); // stops here if the numbers don't add up
        // "Grouping gaps": our own code puts the gaps in the order the gap loop asks them.
        setGapOrder(orderGaps(result.cards));
        setFit(result.fit);
        setPlaces({ roles: result.roles ?? [], projects: result.projects ?? [] });
        setCards(result.cards);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorKind(failure));
      })
      .finally(() => clearTimeout(limit));
    return () => {
      clearTimeout(limit);
      controller.abort();
    };
  }, [attempt, stopped, error, hasCards, matchingAllowed, requirements, checkId, contactChoice, resumeText, mockNow]);

  // Show the next ✓ once that step is really finished AND it has been on
  // screen for MIN_STEP_VISIBLE_MS. This is the only waiting we add.
  useEffect(() => {
    if (error || stopped || shownDone >= steps.length || finished <= shownDone) return;
    const wait = Math.max(0, stepShownAt.current + MIN_STEP_VISIBLE_MS - performance.now());
    const timer = setTimeout(() => {
      const nextDelay = prefersReducedMotion() ? 0 : STEP_ENTER_DELAY_MS;
      stepShownAt.current = performance.now() + nextDelay; // next step appears after the ✓
      setAnnouncement(`Done: ${steps[shownDone].done}`);
      setShownDone((n) => n + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [finished, shownDone, error, stopped, steps]);

  // All steps done: after a short pause, hand the results to S4.
  useEffect(() => {
    if (!allDone || !cards || !fit || !checkId || stopped || error) return;
    const timer = setTimeout(() => onDone({ cards, blockers, fit, ...places, checkId }), RESULTS_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [allDone, cards, blockers, fit, places, checkId, stopped, error, onDone]);

  // When an error screen appears ("took too long" or X1), focus its retry button.
  useEffect(() => {
    if (error) retryRef.current?.focus();
  }, [error]);

  // The card (and the button just pressed) disappears, so keep keyboard focus
  // inside the message instead of losing it to the page.
  function handleChoice(choice: "hide" | "keep") {
    onContactChoice(choice);
    document.getElementById("checking-heading")?.focus();
  }

  // Stop icon: freeze right here. Nothing is cleared; the inputs stay as they are.
  // "stopped" makes the stage effects above clean up, which aborts the running request.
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
    setError(null);
    setRequirements(null);
    setCheckId(null); // a new check gets a new ID (and is counted again)
    setCards(null);
    setBlockers([]);
    setFit(null);
    setGapOrder(null);
    setShownDone(0);
    setAnnouncement("");
    setAttempt((n) => n + 1);
  }

  // ---------- Job post too long (own message, job post editable here) ----------
  if (jobPostTooLong) {
    return (
      <TooLongInput
        id="long-job-post"
        label="Job post"
        value={jobPost}
        tooLongMessage={JOB_POST_TOO_LONG}
        maxChars={MAX_JOB_POST_CHARS}
        check={checkJobPost}
        headingRef={headingRef}
        onCheck={(shorter) => {
          onJobPostChange(shorter); // new job post, same resume
          handleRetry(); // fresh check
        }}
      />
    );
  }

  // ---------- Resume too long (own message, resume text editable here) ----------
  if (resumeTooLong) {
    return (
      <TooLongInput
        id="long-resume"
        label="Resume text"
        value={resumeText}
        tooLongMessage={RESUME_TOO_LONG}
        maxChars={MAX_RESUME_CHARS}
        check={(text) => (text ? null : S2_ERRORS.pasteEmpty)}
        mono
        headingRef={headingRef}
        onCheck={(shorter) => {
          onResumeChange(shorter); // new resume text, same job post
          handleRetry(); // fresh check
        }}
      />
    );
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

  // ---------- Free-check limit, or own input in demo mode ----------
  // NEW screen, simple for now (Dev designs it later). The job post and resume are
  // kept; "Try a sample" puts the sample in both boxes and goes to the job post step.
  const limitMessage =
    error === "limit_device"
      ? LIMIT_COPY.device
      : error === "limit_global"
        ? LIMIT_COPY.global
        : error === "demo_only"
          ? LIMIT_COPY.demoOnly
          : null;
  if (limitMessage) {
    return (
      <section className="w-full max-w-[480px]">
        <h1 ref={headingRef} tabIndex={-1} className="text-base text-primary focus:outline-none">
          {limitMessage}
        </h1>
        {/* retryRef: the screen's main button gets focus when it appears */}
        <Button ref={retryRef} onClick={onTrySample} className="mt-4">
          {LIMIT_COPY.button}
        </Button>
      </section>
    );
  }

  // ---------- The check expired (stage 2 came too late) ----------
  // NEW state, simple for now. "Start a new check": same job post and resume, a new counted check.
  if (error === "check_expired") {
    return (
      <section className="w-full max-w-[480px]">
        <h1 ref={headingRef} tabIndex={-1} className="text-base text-primary focus:outline-none">
          {CHECK_EXPIRED_COPY.message}
        </h1>
        <p className="mt-1 text-sm text-secondary">{CHECK_EXPIRED_COPY.note}</p>
        <Button ref={retryRef} onClick={handleRetry} className="mt-4">
          {CHECK_EXPIRED_COPY.button}
        </Button>
      </section>
    );
  }

  // ---------- X1: something went wrong ----------
  // Shown in place: the job post and resume are kept.
  // "Too many requests" (prototype-v2) ONLY when the AI is really busy; every
  // other error gets the honest general message.
  if (error) {
    const copy = error === "busy" ? X1_COPY : X1_UNEXPECTED_COPY;
    return (
      <section className="w-full max-w-[480px]">
        <h1 ref={headingRef} tabIndex={-1} className="text-base text-primary focus:outline-none">
          {copy.title}
        </h1>
        <div role="alert">
          <BotLine className="mt-4">{copy.body}</BotLine>
        </div>
        {/* ml-7: lines up with the text after the 20px icon + 8px gap */}
        <Button ref={retryRef} onClick={handleRetry} className="ml-7 mt-3">
          {copy.button}
        </Button>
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
                  <CheckIcon className="tick-pop h-4 w-4 text-shown-accent" />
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
          <div className="mt-4 flex items-center justify-end gap-2 sm:gap-5">
            <Button variant="text" onClick={() => handleChoice("keep")}>
              Keep as is
            </Button>
            <Button onClick={() => handleChoice("hide")}>Hide while checking</Button>
          </div>
        </div>
      )}

    </section>
  );
}
