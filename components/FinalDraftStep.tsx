import { Fragment, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { addedLines } from "@/lib/ai/gapLoop";
import type { Card } from "@/lib/ai/types";
import { buildResume, fileNameFor, newLinesText, type Placement, type ResumeLine } from "@/lib/resume/build";
import { layoutRows, spaceAbove, type Row } from "@/lib/resume/layout";
import Button from "./Button";
import AtsBadge from "./AtsBadge";
import type { Places } from "./GapChat";
import { ArrowLeftIcon } from "./icons";
import ReadyHero from "./ReadyHero";
import { FINAL, TOASTS } from "./s6Copy";
import Toast, { type ToastData } from "./Toast";

/*
  S7 Final draft (JPG 7, mobile M5).
  - The full resume: the text the user checked in S2, with the phone and email
    (hiding them only changed what was sent for checking), plus the new lines
    under their role / project.
  - "New lines on top" switch (Dev 18 Dec, replaces the S6 question): on = top of
    the role (default), off = end of the role. The preview updates at once.
  - New lines are highlighted (green; related work blue) in the PREVIEW only:
    a colour bar + light background, NEW at the end of the line.
    "Highlight new lines" (desktop only; always on on mobile) turns that off.
    The PDF and Copy text never have it.
  - Download PDF: made in the browser (lib/resume/pdf.ts), never sent anywhere.
*/

type FinalDraftStepProps = {
  cards: Card[];
  places: Places;
  resumeText: string; // the text checked in S2 (with contact details)
  placement: Placement;
  onPlacement: (p: Placement) => void;
  headingRef: Ref<HTMLHeadingElement>;
  quietDownload: boolean; // true while the feedback popup will say "PDF downloaded" itself (D3 #2)
  onBack: () => void; // mobile back arrow → S6
  onDownloaded: () => void; // S8 feedback
};

export default function FinalDraftStep({ cards, places, resumeText, placement, onPlacement, headingRef, quietDownload, onBack, onDownloaded }: FinalDraftStepProps) {
  const added = addedLines(cards);
  const built = useMemo(
    () =>
      buildResume(
        resumeText,
        places,
        added.map((c) => ({ line: c.addedLine!, place: c.addedRole ?? "", status: c.status === "related" ? "related" : "shown", order: c.addedOrder ?? 0 })),
        placement,
      ),
    // added is derived from cards
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resumeText, places, cards, placement],
  );
  const fileName = fileNameFor(built.lines);
  const [highlight, setHighlight] = useState(true);
  const [making, setMaking] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastId = useRef(0);
  const showToast = (message: string) => setToast({ id: ++toastId.current, message });

  // Plain text: no highlight, no NEW tags.
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(TOASTS.copied);
    } catch {
      // Some browsers block the clipboard. Try the older way once, then say so.
      showToast(copyTheOldWay(text) ? TOASTS.copied : TOASTS.copyFailed);
    }
  }

  const copyText = () => copy(built.plain); // the full resume
  const copyNewLines = () => copy(newLinesText(built.groups)); // only the added lines, under their role

  async function download() {
    if (making) return;
    setMaking(true);
    try {
      const { downloadResumePdf } = await import("@/lib/resume/pdf"); // jsPDF loads only now
      await downloadResumePdf(built.lines, fileName);
      if (!quietDownload) showToast(TOASTS.downloaded);
      onDownloaded();
    } catch {
      showToast(TOASTS.pdfFailed);
    } finally {
      setMaking(false);
    }
  }

  const hasNew = added.length > 0;
  // Controls under the name block (Dev 18 Dec). Only when there are new lines.
  // Desktop: "Highlight new lines" on the left, the switch on the right. Mobile: the switch only.
  const controls = hasNew && (
    <div className="mt-3 flex items-center justify-between gap-4 rounded-lg bg-subtle px-3 py-2 font-sans">
      <label className="hidden cursor-pointer items-center gap-2 text-sm text-primary sm:flex">
        <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} className="h-4 w-4 accent-[var(--action-primary)]" />
        {FINAL.highlight}
      </label>
      <PlacementSwitch placement={placement} onPlacement={onPlacement} />
    </div>
  );
  const downloadButton = (
    <Button variant="confirm" onClick={download} aria-busy={making || undefined} className="px-4">
      {making ? FINAL.making : FINAL.downloadPdf}
    </Button>
  );

  return (
    <div className="flex flex-1 flex-col">
      <Toast toast={toast} onClose={() => setToast(null)} duration={4000} />

      {/* The big title: desktop only (M5 has none), but always there for screen readers and focus */}
      <div className="sr-only sm:not-sr-only">
        <ReadyHero subtitle={FINAL.subtitle} headingRef={headingRef} />
      </div>

      <div className="mx-auto w-full max-w-[792px] px-4 pb-12 pt-4 sm:pb-16 sm:pt-0">
        {/* Mobile bar (M5): back, file name, ATS pill and its info button, all on ONE line
            (Dev 23 Dec). Too long: the name gets "…", the pill never moves. Then the two buttons. */}
        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={onBack}
            aria-label={FINAL.back}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle text-primary"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <p title={fileName} className="min-w-0 flex-1 truncate text-[15px] font-semibold text-primary">
            {fileName}
          </p>
          <span className="shrink-0">
            <AtsBadge label={FINAL.ats} />
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:hidden">
          <Button variant="outline" onClick={copyText} className="h-11">
            {FINAL.copyText}
          </Button>
          <Button variant="confirm" onClick={download} aria-busy={making || undefined} className="h-11">
            {making ? FINAL.making : FINAL.downloadPdf}
          </Button>
        </div>

        {/* Desktop bar (JPG 7) */}
        <div className="hidden items-center justify-between gap-4 sm:flex">
          <div className="flex min-w-0 items-center gap-2">
            <p title={fileName} className="min-w-0 truncate text-[15px] font-semibold text-primary">
              {fileName}
            </p>
            <span className="shrink-0">
              <AtsBadge label={FINAL.ats} />
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <Button variant="text" onClick={copyText}>
              {FINAL.copyText}
            </Button>
            {downloadButton}
          </div>
        </div>

        {/* Only the added lines, for people who keep their own layout (Dev, 23 Dec) */}
        {hasNew && (
          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="min-w-0 text-sm text-secondary">{FINAL.copyNewHint}</p>
            <Button variant="outline" onClick={copyNewLines} className="shrink-0 whitespace-nowrap">
              {FINAL.copyNew}
            </Button>
          </div>
        )}

        {/* The preview. It scrolls on its own on desktop, so it can be reached and scrolled by keyboard. */}
        <section
          aria-label={FINAL.previewLabel}
          tabIndex={0}
          className="enter-panel relative mt-4 rounded-xl border border-default bg-surface px-4 py-4 sm:max-h-[405px] sm:overflow-y-auto sm:px-6 sm:py-6"
        >
          <ResumePreview lines={built.lines} highlight={highlight} controls={controls} />
        </section>

        {/* Desktop only: back to S6 (mobile has the back arrow at the top, M5). Nothing is lost. */}
        <div className="mt-4 hidden sm:block">
          <Button variant="text" onClick={onBack}>
            {FINAL.backLink}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Older copy method: put the text in a hidden box, select it, copy. Returns false if the browser says no.
function copyTheOldWay(text: string): boolean {
  const before = document.activeElement as HTMLElement | null; // focus goes back here after
  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.style.position = "fixed";
  box.style.opacity = "0";
  document.body.appendChild(box);
  box.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  box.remove();
  before?.focus();
  return ok;
}

/*
  "New lines on top" switch: label on the left, switch on the right.
  A real button with role="switch"; clicking the label works too.
  Track: black when on, text/secondary grey when off (both easy to see on the grey row).
*/
function PlacementSwitch({ placement, onPlacement }: { placement: Placement; onPlacement: (p: Placement) => void }) {
  const on = placement === "top";
  return (
    <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
      <label htmlFor="new-on-top" className="cursor-pointer text-sm text-primary">
        {FINAL.newOnTop}
      </label>
      <button
        id="new-on-top"
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onPlacement(on ? "end" : "top")}
        // before: = invisible 44px-tall tap area (CLAUDE.md), the switch itself stays 24px
        className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[''] ${on ? "bg-action" : "bg-secondary"}`}
      >
        <span aria-hidden="true" className={`h-5 w-5 rounded-full bg-surface ${on ? "translate-x-4" : ""}`} />
      </button>
    </div>
  );
}

const PX = 1.4; // the PDF's 10pt text is 14px here

/*
  The resume, drawn like the PDF: the same rows and the same spacing (lib/resume/layout.ts),
  in the PDF's own font (Noto Sans). The controls (if any) go right under the name block.
*/
function ResumePreview({ lines, highlight, controls }: { lines: ResumeLine[]; highlight: boolean; controls: ReactNode }) {
  const rows = layoutRows(lines);
  // How many rows the name block has (name + contact lines). 0 = none: the controls go first.
  const firstOther = rows.findIndex((r) => r.kind !== "name" && r.kind !== "contact");
  const nameBlock = firstOther === -1 ? rows.length : firstOther;
  return (
    <div className="font-resume text-primary [overflow-wrap:anywhere]">
      {nameBlock === 0 && controls}
      {rows.map((row, i) => (
        <Fragment key={i}>
          <div style={{ paddingTop: spaceAbove(row, rows[i - 1]) * PX }}>
            <PreviewRow row={row} highlight={highlight} />
          </div>
          {i === nameBlock - 1 && controls}
        </Fragment>
      ))}
    </div>
  );
}

// One row of the preview, styled like the PDF.
function PreviewRow({ row, highlight }: { row: Row; highlight: boolean }) {
  switch (row.kind) {
    case "name":
      return <p className="text-center text-[25px] font-bold leading-[34px]">{row.text}</p>;
    case "contact":
      return <p className="text-center text-[13px] leading-[18px] text-secondary">{row.text}</p>;
    case "heading":
      return <p className="border-b border-primary text-[15px] font-bold leading-5">{row.text}</p>;
    case "role":
      return (
        <p className="flex justify-between gap-4 text-sm font-bold leading-5">
          <span className="min-w-0">{row.left}</span>
          {/* The space keeps "Northwheel Logistics Mar 2023" apart when the text is selected */}
          {row.right && <span className="shrink-0 whitespace-nowrap"> {row.right}</span>}
        </p>
      );
    case "text":
      return <p className="text-sm leading-5">{row.text}</p>;
    case "bullet":
      return <Bullet row={row} highlight={highlight} />;
  }
}

// A bullet. A new line (highlight on) gets only a colour bar + light background,
// and the NEW (related: RELATED) tag at the right end of the line (Dev 18 Dec).
function Bullet({ row, highlight }: { row: Extract<Row, { kind: "bullet" }>; highlight: boolean }) {
  const related = row.isNew === "related";
  const on = highlight && !!row.isNew;
  const wash = on
    ? related
      ? "bg-related-work/10 border-related-work"
      : "bg-highlight border-shown"
    : "border-transparent";
  return (
    <p className={`flex gap-2 border-l-2 pl-1 text-sm leading-5 transition-colors duration-200 motion-reduce:transition-none ${wash}`}>
      <span aria-hidden="true" className="shrink-0">
        •
      </span>
      <span className="min-w-0 flex-1">{row.text}</span>
      {on && (
        <span className={`shrink-0 self-start pr-2 text-xs font-bold leading-5 tracking-wide ${related ? "text-related-work" : "text-success-strong"}`}>
          {related ? FINAL.relatedTag : FINAL.newTag}
        </span>
      )}
    </p>
  );
}
