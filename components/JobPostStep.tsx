import { useRef, type Ref } from "react";
import StepCard from "./StepCard";
import FieldError from "./FieldError";
import Button from "./Button";

// Step 1 card: "Paste the job post".
// It only shows things. The checks happen in StartFlow, which owns the state.
type JobPostStepProps = {
  value: string;
  error: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
  onChange: (value: string) => void;
  onTrySample: () => void;
  onNext: () => boolean; // returns true when the job post passed the checks
};

export default function JobPostStep({
  value,
  error,
  headingRef,
  onChange,
  onTrySample,
  onNext,
}: JobPostStepProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleNext() {
    const ok = onNext();
    // On an error, put the cursor back in the box so the user can fix it.
    if (!ok) textareaRef.current?.focus();
  }

  return (
    <StepCard
      title="Paste the job post"
      description="I'll read what the role asks for, then check it against your own resume line by line."
      headingRef={headingRef}
    >
      <label htmlFor="job-post" className="sr-only">
        Job post
      </label>
      <textarea
        ref={textareaRef}
        id="job-post"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste the job post here..."
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "job-post-error" : undefined}
        className={`mt-4 block h-[100px] w-full resize-none rounded-lg border bg-surface px-3 py-3 text-sm text-primary placeholder:text-secondary ${
          error ? "border-error" : "border-default"
        }`}
      />
      <FieldError id="job-post-error" message={error} />

      <div className="mt-4 flex items-center justify-end gap-2 sm:mt-5 sm:gap-5">
        <Button variant="text" onClick={onTrySample}>
          Try a sample
        </Button>
        <Button onClick={handleNext}>Next</Button>
      </div>
    </StepCard>
  );
}
