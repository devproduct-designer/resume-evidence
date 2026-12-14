import { useRef, type Ref } from "react";
import BotLine from "./BotLine";
import Button from "./Button";
import FieldError from "./FieldError";

// S2a "Check your resume text": the text read from the PDF, editable.
// Matching later runs only on what's in this box (CLAUDE.md).
type ReviewTextStepProps = {
  value: string;
  error: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
  onChange: (value: string) => void;
  onUploadDifferent: () => void;
  onConfirm: () => boolean; // true when the text passed the check
};

export default function ReviewTextStep({
  value,
  error,
  headingRef,
  onChange,
  onUploadDifferent,
  onConfirm,
}: ReviewTextStepProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleConfirm() {
    if (!onConfirm()) textareaRef.current?.focus();
  }

  return (
    <section className="w-full max-w-[456px]">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-base text-primary focus:outline-none"
      >
        Check your resume text
      </h1>
      <BotLine className="mt-4">Check this text. I&apos;ll match only what&apos;s here</BotLine>

      <label htmlFor="pdf-text" className="sr-only">
        Resume text from your PDF
      </label>
      <textarea
        ref={textareaRef}
        id="pdf-text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "pdf-text-error" : undefined}
        className={`mt-3 block h-[170px] w-full resize-none rounded-lg border bg-surface px-2.5 py-3 font-mono text-[11px] leading-[14px] text-primary ${
          error ? "border-error" : "border-default"
        }`}
      />
      <FieldError id="pdf-text-error" message={error} />

      <div className="mt-5 flex items-center justify-end gap-5">
        <Button variant="text" onClick={onUploadDifferent}>
          Upload a different PDF
        </Button>
        <Button onClick={handleConfirm}>Looks good, check</Button>
      </div>
    </section>
  );
}
