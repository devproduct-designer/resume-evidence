import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import BotLine from "./BotLine";
import Button from "./Button";
import Logo from "./Logo";
import { QuestionIcon, RetryIcon } from "./icons";
import {
  CHECK_TIMEOUT_MS,
  MIN_STEP_VISIBLE_MS,
  PLACEHOLDER_STEP_MS,
  PREVIEW_TIMEOUT_MS,
  STEP_ENTER_DELAY_MS,
  STEP_MATCHING,
  WAITING_FOR_ANSWER,
  checkingSteps,
  contactQuestion,
  findContactDetails,
  placeholderRequirementCount,
} from "./s2s3Copy";

export type ContactChoice = "hide" | "keep" | null;

// S3 "Checking": live steps, Stop, privacy question, and "That took too long".
type CheckingStepProps = {
  jobPost: string;
  resumeText: string;
  contactChoice: ContactChoice;
  previewTooLong: boolean; // from ?preview=too-long, for testing
  headingRef?: Ref<HTMLHeadingElement>;
  onContactChoice: (choice: "hide" | "keep") => void;
  onStop: () => void;
};

// Where the moving bot icon sits: next to a step (its number), the privacy question, or the results line.
type IconSpot = number | "privacy" | "results" | null;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Where a spot sits inside the section. offsetLeft/offsetTop ignore the 4px slide-in,
// so the icon goes where the line will end up, not where it is mid-animation.
// A line that is animating becomes the spot's "offsetParent", so we add up
// the offsets step by step until we reach the section.
function positionIn(section: HTMLElement, spot: HTMLElement) {
  let x = 0;
  let y = 0;
  let el: HTMLElement | null = spot;
  while (el && el !== section) {
    x += el.offsetLeft;
    y += el.offsetTop;
    el = el.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

// Moves the bot icon onto a spot. It glides only when it goes to a NEW line.
// If its own line just shifted (the window resized), it moves with the line
// instantly instead of lagging behind it.
function moveIcon(
  section: HTMLElement | null,
  icon: HTMLElement | null,
  spot: HTMLElement | null,
  glide: boolean,
) {
  if (!section || !icon) return;
  if (!spot) {
    icon.style.visibility = "hidden";
    return;
  }
  const { x, y } = positionIn(section, spot);
  icon.style.visibility = "visible";
  const target = `${x},${y}`;
  if (target === icon.dataset.target) return; // already there or gliding there: leave it alone
  icon.dataset.target = target;
  if (!glide) icon.style.transition = "none";
  icon.style.transform = `translate(${x}px, ${y}px)`;
  if (!glide) {
    void icon.offsetWidth; // apply the jump now, before turning gliding back on
    icon.style.transition = "";
  }
  // The first time, jump straight there; after that, glide (see .bot-traveler in globals.css).
  if (!icon.dataset.placed) {
    requestAnimationFrame(() => {
      icon.dataset.placed = "true";
    });
  }
}

export default function CheckingStep({
  jobPost,
  resumeText,
  contactChoice,
  previewTooLong,
  headingRef,
  onContactChoice,
  onStop,
}: CheckingStepProps) {
  // Progress reported by the (placeholder) AI.
  const [jobPostDone, setJobPostDone] = useState(false); // step 0
  const [matchingStepsDone, setMatchingStepsDone] = useState(0); // steps 2 and 3: 0, 1 or 2
  // How many steps show a ✓ on screen. Catches up with the real progress,
  // but each step stays visible at least MIN_STEP_VISIBLE_MS first.
  const [shownDone, setShownDone] = useState(0);
  // Text for screen readers: the step that just finished.
  const [announcement, setAnnouncement] = useState("");
  const [tooLong, setTooLong] = useState(false);
  const [attempt, setAttempt] = useState(0); // goes up on "Try again"
  const retryRef = useRef<HTMLButtonElement>(null);
  const stepShownAt = useRef(0); // when the step now running appeared on screen

  // The moving bot icon and the empty spots it can sit in.
  const iconRef = useRef<HTMLSpanElement>(null);
  const stepSpotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const privacySpotRef = useRef<HTMLSpanElement>(null);
  const resultsSpotRef = useRef<HTMLSpanElement>(null);
  const currentSpotRef = useRef<HTMLElement | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // Memoized so the ✓ timer below isn't restarted on every render.
  const steps = useMemo(() => checkingSteps(placeholderRequirementCount(jobPost)), [jobPost]);
  const allDone = shownDone >= steps.length;

  // Step 1 ("Read your resume") happens here, in the browser: we already have the
  // text, and we look for a phone number or email. Nothing is sent anywhere.
  // The resume text itself is never changed.
  const contacts = useMemo(() => findContactDetails(resumeText), [resumeText]);
  const hasContacts = contacts.phone || contacts.email;

  // Steps finished for real: job post (AI) → resume (browser, instant) → matching steps (AI).
  const finished = jobPostDone ? STEP_MATCHING + matchingStepsDone : 0;

  // Matching may start only once the resume step shows ✓ AND the privacy
  // question is answered (or wasn't needed).
  const waitingForAnswer = hasContacts && contactChoice === null && shownDone >= STEP_MATCHING;
  const matchingAllowed = shownDone >= STEP_MATCHING && (!hasContacts || contactChoice !== null);

  const questionShowing = waitingForAnswer;
  const resultsShowing = allDone;
  const iconSpot: IconSpot = questionShowing
    ? "privacy"
    : !allDone
      ? shownDone
      : resultsShowing
        ? "results"
        : null;

  /*
    TODO(AI): PLACEHOLDER for step 0 (job post). This timer pretends the AI read
    the job post. Replace it with the real call. Send ONLY the job post here,
    never the resume.
  */
  useEffect(() => {
    if (tooLong) return;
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
  }, [attempt, tooLong, previewTooLong]);

  /*
    TODO(AI): PLACEHOLDER for steps 2 and 3 (matching, grouping gaps).

    PRIVACY (keep this rule when the real AI is wired):
    - This is the FIRST moment the resume may leave the browser. It runs only
      after the privacy answer (matchingAllowed), never before.
    - If the person chose "Hide while checking", remove the phone number and
      email from the text BEFORE sending it. Put them back in the final resume.
    - Send only the text the person checked in S2 (CLAUDE.md).
  */
  useEffect(() => {
    if (tooLong || !matchingAllowed) return;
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
  }, [matchingAllowed, tooLong, attempt]);

  // Show the next ✓ once that step is really finished AND it has been on
  // screen for MIN_STEP_VISIBLE_MS. This is the only waiting we add.
  useEffect(() => {
    if (tooLong || shownDone >= steps.length || finished <= shownDone) return;
    const wait = Math.max(0, stepShownAt.current + MIN_STEP_VISIBLE_MS - performance.now());
    const timer = setTimeout(() => {
      const nextDelay = prefersReducedMotion() ? 0 : STEP_ENTER_DELAY_MS;
      stepShownAt.current = performance.now() + nextDelay; // next step appears after the ✓
      setAnnouncement(`Done: ${steps[shownDone].done}`);
      setShownDone((n) => n + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [finished, shownDone, tooLong, steps]);

  // While we wait for the privacy answer, the matching step's 600ms clock
  // starts only when matching actually starts.
  useEffect(() => {
    if (matchingAllowed && hasContacts && shownDone === STEP_MATCHING) {
      stepShownAt.current = Math.max(stepShownAt.current, performance.now());
    }
  }, [matchingAllowed, hasContacts, shownDone]);

  // After every render, put the bot icon on its spot (it glides if the spot changed).
  useLayoutEffect(() => {
    const spot =
      iconSpot === "privacy"
        ? privacySpotRef.current
        : iconSpot === "results"
          ? resultsSpotRef.current
          : typeof iconSpot === "number"
            ? stepSpotRefs.current[iconSpot]
            : currentSpotRef.current; // nowhere new: stay put
    const isNewSpot = spot !== currentSpotRef.current;
    currentSpotRef.current = spot;
    moveIcon(sectionRef.current, iconRef.current, spot, isNewSpot);
  });

  // If the window is resized and lines wrap differently, keep the icon on its spot.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new ResizeObserver(() =>
      moveIcon(section, iconRef.current, currentSpotRef.current, false),
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [tooLong]);

  // When "That took too long" appears, put keyboard focus on the retry button.
  useEffect(() => {
    if (tooLong) retryRef.current?.focus();
  }, [tooLong]);

  function handleRetry() {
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

  // ---------- Live steps ----------
  // 560px: wide enough for the longest step on one line (Figma 2b).
  // The privacy card below stays 480px.
  return (
    <section ref={sectionRef} className="relative w-full max-w-[560px]">
      <h1 ref={headingRef} tabIndex={-1} className="text-base text-primary focus:outline-none">
        Comparing your resume with the job post
      </h1>

      {/*
        All 4 rows are in the page from the start, so their height is reserved:
        Stop and the privacy card never move when a step appears.
        Rows that haven't started are invisible (and hidden from screen readers).
      */}
      <ol className="mt-1 flex flex-col gap-1 text-base">
        {steps.map((step, index) => {
          const state = index < shownDone ? "done" : index === shownDone ? "active" : "upcoming";
          const waiting = state === "active" && index === STEP_MATCHING && waitingForAnswer;
          const iconIsHere = iconSpot === index;
          const rowClass =
            state === "upcoming"
              ? "invisible"
              : `enter-up ${index > 0 ? "enter-after" : ""}`;
          return (
            <li key={index} aria-hidden={state === "upcoming"} className={`flex items-start gap-2 ${rowClass}`}>
              {/* 20px spot: ✓ when done, the bot icon while running, → if the icon is elsewhere */}
              <span
                ref={(el) => {
                  stepSpotRefs.current[index] = el;
                }}
                aria-hidden="true"
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center"
              >
                {state === "done" && <span className="tick-pop text-success">✓</span>}
                {state === "active" && !iconIsHere && <span className="text-needs-input">→</span>}
              </span>
              {state === "done" ? (
                <span className="text-primary">
                  <span className="sr-only">Done: </span>
                  {step.done}
                </span>
              ) : waiting ? (
                // Waiting for the privacy answer: not working, so no shimmer.
                <span className="text-secondary">{WAITING_FOR_ANSWER}</span>
              ) : (
                <span className={state === "active" ? "shimmer-text" : ""}>
                  <span className="sr-only">In progress: </span>
                  {step.active}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {/* Screen readers: each finished step is announced once. Present from the start, empty. */}
      <div role="status" className="sr-only">
        {announcement}
      </div>

      {!allDone && (
        <Button variant="outline" onClick={onStop} className="mt-4">
          Stop
        </Button>
      )}

      {/* ---------- Privacy question (only if a phone number or email was found) ----------
          Label and card fade in together while the icon glides down to them. */}
      {questionShowing && (
        <div className="mt-10 max-w-[480px] enter-up">
          <BotLine iconSlotRef={privacySpotRef}>Before we show results</BotLine>
          <div className="mt-2 rounded-xl border border-default bg-surface p-3">
            <p id="contact-question" className="flex gap-2 text-base text-primary">
              <QuestionIcon className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
              <span>{contactQuestion(contacts)}</span>
            </p>
            <p className="mt-2 text-sm leading-5 text-secondary">
              I don&apos;t need them to match your experience. I&apos;ll hide them while
              checking and put them back in your final resume.
            </p>
            <div className="mt-4 flex items-center justify-end gap-5">
              <Button variant="text" onClick={() => onContactChoice("keep")}>
                Keep as is
              </Button>
              <Button onClick={() => onContactChoice("hide")}>Hide while checking</Button>
            </div>
          </div>
        </div>
      )}

      {hasContacts && contactChoice !== null && (
        <BotLine className="mt-10">
          {contactChoice === "hide"
            ? "Okay, I'll hide your contact details while checking."
            : "Okay, I'll keep your contact details as is."}
        </BotLine>
      )}

      {/* Results screen (S4) comes later */}
      <div role="status">
        {resultsShowing && (
          <BotLine iconSlotRef={resultsSpotRef} className="mt-6 enter-up">
            Results coming soon
          </BotLine>
        )}
      </div>

      {/* The one bot icon that moves between lines. Three layers so the
          move, the fade-in and the pulse don't fight over the same property. */}
      <span
        ref={iconRef}
        aria-hidden="true"
        className="bot-traveler pointer-events-none absolute left-0 top-0 h-5 w-5"
      >
        <span className="bot-fade-in block h-5 w-5">
          <span className={`block h-5 w-5 ${typeof iconSpot === "number" ? "bot-pulse" : ""}`}>
            <Logo className="h-5 w-5 text-shown-accent" />
          </span>
        </span>
      </span>
    </section>
  );
}
