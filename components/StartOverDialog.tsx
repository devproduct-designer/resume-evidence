import { useEffect, useRef } from "react";
import Button from "./Button";

// "Start over?" confirm popup (copy from prototype-v2).
// Uses the browser's built-in <dialog>: it keeps keyboard focus inside,
// closes on Esc, and puts focus back on the Start over button afterwards.
type StartOverDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function StartOverDialog({ open, onCancel, onConfirm }: StartOverDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open or close the real <dialog> when `open` changes.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="start-over-title"
      aria-describedby="start-over-text"
      onCancel={(e) => {
        e.preventDefault(); // we close it ourselves through `open`
        onCancel();
      }}
      // Clicking the dark area outside the card = Cancel
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[400px] rounded-2xl border border-default bg-surface p-0 text-primary backdrop:bg-scrim"
    >
      <div className="p-6">
        <h2 id="start-over-title" className="text-lg font-semibold">
          Start over?
        </h2>
        <p id="start-over-text" className="mt-2 text-sm leading-5 text-secondary">
          This clears the job post, your resume and your answers.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Start over
          </Button>
        </div>
      </div>
    </dialog>
  );
}
