"use client";

import { useEffect, useRef, useState } from "react";
import Button from "./Button";

// Bottom bar with the Privacy link.
// It opens a small popup in the bottom-right corner (Figma 1g).
// It's a <button> because it opens a popup, not a new page.
export default function AppFooter() {
  const [open, setOpen] = useState(false);
  const linkRef = useRef<HTMLButtonElement>(null);
  const gotItRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Keyboard: move focus into the popup when it opens,
  // and back to the Privacy link when it closes.
  useEffect(() => {
    if (open) gotItRef.current?.focus();
    else if (wasOpen.current) linkRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // Esc closes the popup.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <footer className="flex justify-center py-6">
      <button
        ref={linkRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="rounded-sm text-base text-secondary hover:text-primary hover:underline"
      >
        Privacy
      </button>

      {open && (
        <div
          role="dialog"
          aria-labelledby="privacy-title"
          className="fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-[400px] rounded-xl border border-default bg-surface p-6 shadow-lg sm:bottom-[30px] sm:right-[30px]"
        >
          <h2 id="privacy-title" className="text-base text-primary">
            Privacy
          </h2>
          <ul className="mt-4 flex flex-col gap-2 text-sm leading-5 text-secondary">
            <li>We don&apos;t store your resume</li>
            <li>We only count anonymous usage</li>
            <li>Email in feedback is optional and only used to contact you about your feedback</li>
            <li>Contact details can be hidden while checking</li>
          </ul>
          <Button ref={gotItRef} onClick={() => setOpen(false)} className="mt-4 w-full">
            Got it
          </Button>
        </div>
      )}
    </footer>
  );
}
