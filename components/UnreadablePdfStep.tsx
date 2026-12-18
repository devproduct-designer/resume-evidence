import { useRef, type Ref } from "react";
import BotLine from "./BotLine";
import Button from "./Button";
import FieldError from "./FieldError";
import { QuestionIcon } from "./icons";
import PdfPickButton from "./PdfPickButton";

// S2c: no text could be read (scanned image or password-protected).
// The user pastes the text instead. We never fill in sample text here.
type UnreadablePdfStepProps = {
  value: string;
  error: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
  onChange: (value: string) => void;
  onTryAnother: (file: File) => void; // opens the file picker straight away
  onUseText: () => boolean; // true when the pasted text passed the check
};

export default function UnreadablePdfStep({
  value,
  error,
  headingRef,
  onChange,
  onTryAnother,
  onUseText,
}: UnreadablePdfStepProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleUseText() {
    if (!onUseText()) textareaRef.current?.focus();
  }

  return (
    <section className="w-full max-w-[456px]">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-base text-primary focus:outline-none"
      >
        Resume
      </h1>
      {/* role="alert": screen readers announce this as soon as it appears */}
      <div role="alert">
        <BotLine className="mt-4">I couldn&apos;t read any text from this PDF</BotLine>
      </div>

      {/* Desktop: -mx-3, the card's border sits 12px outside the text column, as in Figma.
          Mobile: inside the column, so both sides have the same 16px page margin (Dev 18 Dec). */}
      <div className="mt-2 rounded-xl border border-default bg-surface p-3 sm:-mx-3">
        <p id="unreadable-why" className="flex gap-2 text-sm text-primary sm:text-base">
          <QuestionIcon className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
          <span>Why: it looks like a scanned image or it&apos;s password-protected.</span>
        </p>

        <label htmlFor="pasted-resume" className="sr-only">
          Paste your resume text
        </label>
        <textarea
          ref={textareaRef}
          id="pasted-resume"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste your resume text here..."
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "pasted-resume-error" : "unreadable-why"}
          className={`mt-2 block h-[100px] w-full resize-none rounded-lg border bg-surface px-3 py-3 text-sm text-primary placeholder:text-secondary ${
            error ? "border-error" : "border-default"
          }`}
        />
        <FieldError id="pasted-resume-error" message={error} />

        <div className="mt-4 flex items-center justify-end gap-2 sm:gap-5">
          <PdfPickButton label="Try another PDF" onFile={onTryAnother} />
          <Button onClick={handleUseText}>Use this text</Button>
        </div>
      </div>
    </section>
  );
}
