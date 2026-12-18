import { useEffect, useRef, useState, type Ref } from "react";
import BotLine from "./BotLine";
import Button from "./Button";
import FieldError from "./FieldError";
import PdfPickButton from "./PdfPickButton";

// S2a "Check your resume text": the text read from the PDF, editable.
// Matching later runs only on what's in this box (CLAUDE.md).
// The same screen is used to change things in place (pencil on the chip):
// then the job post box shows above it, and the person confirms once.
type ReviewTextStepProps = {
  value: string;
  error: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
  hasPdf: boolean; // "Upload a different PDF" vs "Upload a PDF"
  reading: boolean; // a new PDF is being read into this box
  onChange: (value: string) => void;
  onFile: (file: File) => void;
  onConfirm: () => boolean; // true when the text passed the check
  // Only while changing things in place:
  jobPost?: { value: string; error: string | null; onChange: (value: string) => void };
};

export default function ReviewTextStep({
  value,
  error,
  headingRef,
  hasPdf,
  reading,
  onChange,
  onFile,
  onConfirm,
  jobPost,
}: ReviewTextStepProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const jobPostRef = useRef<HTMLTextAreaElement>(null);
  const editing = jobPost !== undefined;

  // Pencil pressed: put the cursor in the job post box.
  useEffect(() => {
    if (editing) jobPostRef.current?.focus();
  }, [editing]);

  // After a failed "Looks good, check", move focus to the first box with an error.
  // (An effect, so it runs after the new error messages are on screen.)
  const [failedTries, setFailedTries] = useState(0);
  const jobPostError = jobPost?.error;
  useEffect(() => {
    if (failedTries === 0) return;
    if (jobPostError) jobPostRef.current?.focus();
    else textareaRef.current?.focus();
  }, [failedTries]); // eslint-disable-line react-hooks/exhaustive-deps -- run only per failed try

  function handleConfirm() {
    if (!onConfirm()) setFailedTries((n) => n + 1);
  }

  return (
    <section className="w-full max-w-[456px]">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-base text-primary focus:outline-none"
      >
        {editing ? "Change your job post or resume" : "Check your resume text"}
      </h1>

      {jobPost && (
        <>
          <label htmlFor="edit-job-post" className="mt-4 block text-sm text-secondary">
            Job post
          </label>
          <textarea
            ref={jobPostRef}
            id="edit-job-post"
            value={jobPost.value}
            onChange={(e) => jobPost.onChange(e.target.value)}
            aria-invalid={jobPost.error ? true : undefined}
            aria-describedby={jobPost.error ? "edit-job-post-error" : undefined}
            className={`mt-2 block h-[100px] w-full resize-none rounded-lg border bg-surface px-3 py-3 text-sm text-primary ${
              jobPost.error ? "border-error" : "border-default"
            }`}
          />
          <FieldError id="edit-job-post-error" message={jobPost.error} />
        </>
      )}

      <BotLine className="mt-4">Check this text. I&apos;ll match only what&apos;s here</BotLine>

      <label htmlFor="pdf-text" className="sr-only">
        Resume text
      </label>
      <textarea
        ref={textareaRef}
        id="pdf-text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        disabled={reading}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "pdf-text-error" : undefined}
        className={`mt-3 block h-[170px] w-full resize-none rounded-lg border bg-surface px-3 py-3 font-mono text-[11px] leading-[14px] text-primary disabled:text-secondary ${
          error ? "border-error" : "border-default"
        }`}
      />
      {/* "Reading your PDF..." shows in place while a new file is read */}
      <div role="status" className="mt-1 text-sm text-secondary">
        {reading ? "Reading your PDF..." : ""}
      </div>
      <FieldError id="pdf-text-error" message={error} />

      <div className="mt-4 flex items-center justify-end gap-2 sm:gap-5">
        <PdfPickButton label={hasPdf ? "Upload a different PDF" : "Upload a PDF"} onFile={onFile} />
        <Button onClick={handleConfirm} disabled={reading}>
          Looks good, check
        </Button>
      </div>
    </section>
  );
}
