"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Button from "./Button";

/*
  The free-check cookie (lib/ai/checks.ts). Must also be on the privacy page
  when there is one (CLAUDE.md). Dev's wording, 18 Dec.
*/
export const PRIVACY_COOKIE_LINE =
  "A random ID in a cookie counts your free checks for the day and whether this browser came back on another day. It isn't linked to you.";

// Bottom bar with the Privacy link.
// It opens a small popup in the bottom-right corner (Figma 1g);
// on mobile a bottom sheet over a dark backdrop (Dev 18 Dec). Smaller footer on mobile.
// It's a <button> because it opens a popup, not a new page.
// Next to it, "Terms" is a link to /terms; the popup links to the full /privacy page (Dev, 18 Dec).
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
    <footer className="flex justify-center gap-6 py-4 sm:py-6">
      <button
        ref={linkRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        // before: = invisible 44px-tall tap area on mobile (CLAUDE.md); nothing visible changes
        className="relative rounded-sm text-sm text-secondary before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[''] hover:text-primary hover:underline sm:text-base"
      >
        Privacy
      </button>
      <Link
        href="/terms"
        className="relative rounded-sm text-sm text-secondary before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[''] hover:text-primary hover:underline sm:text-base"
      >
        Terms
      </Link>
      {/* Dev's portfolio, in a new tab (Dev, 23 Dec). Same style and tap area as the two before it. */}
      <a
        href="https://devdesign.framer.ai"
        target="_blank"
        rel="noopener"
        aria-label="Built by Dev (opens in a new tab)"
        className="relative rounded-sm text-sm text-secondary before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[''] hover:text-primary hover:underline sm:text-base"
      >
        Built by Dev
      </a>

      {/* Mobile only: dark backdrop behind the sheet. Tapping it closes the sheet. */}
      {open && <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-scrim sm:hidden" />}

      {open && (
        <div
          role="dialog"
          aria-labelledby="privacy-title"
          className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl border border-default bg-surface p-6 shadow-lg sm:inset-x-auto sm:bottom-[30px] sm:right-[30px] sm:w-[calc(100%-2rem)] sm:max-w-[400px] sm:rounded-xl"
        >
          <h2 id="privacy-title" className="text-base text-primary">
            Privacy
          </h2>
          <ul className="mt-4 flex flex-col gap-2 text-sm leading-5 text-secondary">
            <li>We don&apos;t store your resume</li>
            <li>We only count anonymous usage</li>
            <li>Email in feedback is optional and only used to contact you about your feedback</li>
            <li>Contact details can be hidden while checking</li>
            <li>{PRIVACY_COOKIE_LINE}</li>
          </ul>
          <Link href="/privacy" onClick={() => setOpen(false)} className="mt-4 inline-block rounded-sm text-sm text-primary underline">
            Read the full privacy page
          </Link>
          <Button ref={gotItRef} onClick={() => setOpen(false)} className="mt-4 h-11 w-full sm:h-9">
            Got it
          </Button>
        </div>
      )}
    </footer>
  );
}
