import { useRef, type ChangeEvent } from "react";
import Button from "./Button";

// A text button that opens the file picker straight away (no extra screen).
// Used for "Upload a different PDF" and "Try another PDF".
type PdfPickButtonProps = {
  label: string;
  onFile: (file: File) => void;
};

export default function PdfPickButton({ label, onFile }: PdfPickButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // The hidden file input fires this after the user picks a file.
  function handlePicked(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    e.target.value = ""; // lets the user pick the same file again
  }

  return (
    <>
      <Button variant="text" onClick={() => inputRef.current?.click()}>
        {label}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handlePicked}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />
    </>
  );
}
