"use client";

import { useEffect, useId, useRef, useState } from "react";
import { InfoIcon } from "./icons";
import { FINAL } from "./s6Copy";

/*
  S7 "ATS-readable format" pill + an info button (Dev, 19 Dec). No score, no "pass".
  The info button is a "toggletip": click (or tap, Enter, Space) shows the text,
  click again, Esc or a click elsewhere hides it. The text is in a status region,
  so screen readers read it when it opens.
*/
export default function AtsBadge({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tipId = useId();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onClick(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <span ref={wrapRef} className="relative inline-flex items-center gap-1">
      <span className="whitespace-nowrap rounded-full border border-shown px-2.5 py-1 text-sm text-success">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={FINAL.atsInfoLabel}
        aria-expanded={open}
        aria-controls={tipId}
        title={FINAL.atsInfoLabel}
        // before: = invisible 44px tap area (CLAUDE.md); the visible button stays 28px
        className="relative flex h-7 w-7 items-center justify-center rounded-full text-secondary before:absolute before:left-1/2 before:top-1/2 before:h-11 before:w-11 before:-translate-x-1/2 before:-translate-y-1/2 before:content-[''] hover:bg-subtle hover:text-primary"
      >
        <InfoIcon className="h-4 w-4" />
      </button>
      <span id={tipId} role="status" className={open ? "absolute right-0 top-full z-20 sm:left-0 sm:right-auto mt-2 w-[min(280px,80vw)] rounded-lg border border-default bg-surface p-3 text-sm leading-5 text-primary shadow-md" : "sr-only"}>
        {open ? FINAL.atsInfo : ""}
      </span>
    </span>
  );
}
