import { useRef, useState, type ChangeEvent, type DragEvent, type Ref } from "react";
import StepCard from "./StepCard";
import FieldError from "./FieldError";
import Button from "./Button";

// Step 2 card: "Now your resume — paste it or upload a PDF".
// For now a PDF is only checked (type + size). Reading its text comes with S2.
type ResumeStepProps = {
  value: string;
  fileName: string | null;
  error: string | null;
  notice: string | null; // e.g. "Next screen coming soon"
  headingRef?: Ref<HTMLHeadingElement>;
  onChange: (value: string) => void;
  onFile: (file: File) => void;
  onRemoveFile: () => void;
  onTrySample: () => void;
  onSubmit: () => boolean; // returns true when the resume passed the checks
};

export default function ResumeStep({
  value,
  fileName,
  error,
  notice,
  headingRef,
  onChange,
  onFile,
  onRemoveFile,
  onTrySample,
  onSubmit,
}: ResumeStepProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleSubmit() {
    const ok = onSubmit();
    if (!ok) textareaRef.current?.focus();
  }

  // The hidden file input fires this after the user picks a file.
  function handleFilePicked(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    e.target.value = ""; // lets the user pick the same file again
  }

  // Drag and drop a PDF onto the text box.
  function handleDrop(e: DragEvent<HTMLTextAreaElement>) {
    const file = e.dataTransfer.files?.[0];
    if (!file) return; // plain text drop: let the browser handle it
    e.preventDefault();
    setDragging(false);
    onFile(file);
  }

  function handleDragOver(e: DragEvent<HTMLTextAreaElement>) {
    if (e.dataTransfer.types.includes("Files")) {
      e.preventDefault();
      setDragging(true);
    }
  }

  const borderColour = error
    ? "border-error"
    : dragging
      ? "border-shown-accent"
      : "border-default";

  return (
    <StepCard
      title="Now your resume — paste it or upload a PDF"
      description="I never add skills, numbers, tools or titles you didn't write or tell me."
      headingRef={headingRef}
    >
      <div className="relative mt-4">
        <label htmlFor="resume" className="sr-only">
          Resume text
        </label>
        <textarea
          ref={textareaRef}
          id="resume"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={() => setDragging(false)}
          placeholder="Paste your resume text here, or drop a PDF..."
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "resume-error" : undefined}
          className={`block h-[100px] w-full resize-none rounded-lg border bg-surface py-3 pl-3 pr-12 text-sm text-primary placeholder:text-secondary ${borderColour}`}
        />

        {/* Upload PDF: icon button in the top-right corner of the box */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Upload PDF"
          title="Upload PDF"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1 0 9.5" />
            <path d="M12 12v8M9 15l3-3 3 3" />
          </svg>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFilePicked}
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>

      <FieldError id="resume-error" message={error} />

      {/* Shows the PDF name once a file passed the checks */}
      {fileName && (
        <p className="mt-3 flex items-center gap-2 text-sm text-secondary">
          <span>
            Added: <strong className="font-medium text-primary">{fileName}</strong>
          </span>
          <button
            type="button"
            onClick={onRemoveFile}
            className="rounded-sm underline hover:text-primary"
          >
            Remove
          </button>
        </p>
      )}

      <div className="mt-5 flex items-center justify-end gap-5">
        <Button variant="text" onClick={onTrySample}>
          Try a sample
        </Button>
        <Button onClick={handleSubmit}>Check my resume</Button>
      </div>

      {/* role="status" makes screen readers announce this message politely */}
      <p role="status" className="mt-3 text-right text-sm text-secondary empty:hidden">
        {notice}
      </p>
    </StepCard>
  );
}
