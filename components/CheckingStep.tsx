import { useEffect, useMemo, useRef, useState, type Ref } from "react";
import BotLine from "./BotLine";
import Button from "./Button";
import { QuestionIcon, RetryIcon } from "./icons";
import {
  CHECK_TIMEOUT_MS,
  PLACEHOLDER_STEP_MS,
  PREVIEW_TIMEOUT_MS,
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

export default function CheckingStep({
  jobPost,
  resumeText,
  contactChoice,
  previewTooLong,
  headingRef,
  onContactChoice,
  onStop,
}: CheckingStepProps) {
  // stage = index of the step in progress. 3 means all 3 steps are done.
  const [stage, setStage] = useState(0);
  const [tooLong, setTooLong] = useState(false);
  const [attempt, setAttempt] = useState(0); // goes up on "Try again"
  const retryRef = useRef<HTMLButtonElement>(null);

  const steps = checkingSteps(placeholderRequirementCount(jobPost));
  const allDone = stage >= steps.length;

  // Checked once, in the browser. The resume text itself is never changed.
  const contacts = useMemo(() => findContactDetails(resumeText), [resumeText]);
  const hasContacts = contacts.phone || contacts.email;

  /*
    TODO(AI): PLACEHOLDER. This timer pretends to run the 3 stages.
    Replace it with the real stages from the AI backend (start the check,
    then update `stage` as the backend reports progress).
  */
  useEffect(() => {
    if (tooLong) return;
    // Preview mode stalls only on the first try, so "Try again" then works.
    const simulateStall = previewTooLong && attempt === 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let finished = false;

    const lastStage = simulateStall ? 1 : steps.length; // stall after step 1
    for (let next = 1; next <= lastStage; next++) {
      timers.push(
        setTimeout(() => {
          setStage(next);
          if (next === steps.length) finished = true;
        }, next * PLACEHOLDER_STEP_MS),
      );
    }

    // If the check isn't finished in time, show "That took too long".
    timers.push(
      setTimeout(
        () => {
          if (!finished) setTooLong(true);
        },
        simulateStall ? PREVIEW_TIMEOUT_MS : CHECK_TIMEOUT_MS,
      ),
    );

    return () => timers.forEach(clearTimeout);
  }, [attempt, tooLong, previewTooLong, steps.length]);

  // When "That took too long" appears, put keyboard focus on the retry button.
  useEffect(() => {
    if (tooLong) retryRef.current?.focus();
  }, [tooLong]);

  function handleRetry() {
    setTooLong(false);
    setStage(0);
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
    <section className="w-full max-w-[560px]">
      <h1 ref={headingRef} tabIndex={-1} className="text-base text-primary focus:outline-none">
        Comparing your resume with the job post
      </h1>

      {/* aria-live: screen readers hear each step as it changes */}
      <ol aria-live="polite" className="mt-1 flex flex-col gap-1 text-base">
        {steps.map((step, index) => {
          const state = index < stage ? "done" : index === stage ? "active" : "pending";
          return (
            <li key={index} className="flex items-baseline gap-1.5">
              {state === "done" && <span aria-hidden="true" className="text-success">✓</span>}
              {state === "active" && <span aria-hidden="true" className="text-needs-input">→</span>}
              {state === "pending" && <span aria-hidden="true" className="text-primary">○</span>}
              <span className={state === "pending" ? "text-secondary" : "text-primary"}>
                <span className="sr-only">
                  {state === "done" ? "Done: " : state === "active" ? "In progress: " : "Next: "}
                </span>
                {state === "done"
                  ? step.done
                  : state === "active"
                    ? step.active
                    : step.active.replace(/\.\.\.$/, "") /* upcoming: no "..." */}
              </span>
            </li>
          );
        })}
      </ol>

      {!allDone && (
        <Button variant="outline" onClick={onStop} className="mt-4">
          Stop
        </Button>
      )}

      {/* ---------- Privacy question (only if a phone number or email was found) ---------- */}
      {hasContacts && contactChoice === null && (
        <div className="mt-10 max-w-[480px]">
          <BotLine>Before we show results</BotLine>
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
        {allDone && (!hasContacts || contactChoice !== null) && (
          <BotLine className="mt-6">Results coming soon</BotLine>
        )}
      </div>
    </section>
  );
}
