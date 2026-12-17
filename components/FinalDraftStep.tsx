import { useMemo, useRef, useState, type Ref } from "react";
import { addedLines } from "@/lib/ai/gapLoop";
import type { Card } from "@/lib/ai/types";
import { buildResume, fileNameFor, type Placement, type ResumeLine } from "@/lib/resume/build";
import Button from "./Button";
import type { Places } from "./GapChat";
import { ArrowLeftIcon } from "./icons";
import ReadyHero from "./ReadyHero";
import { FINAL, TOASTS } from "./s6Copy";
import Toast, { type ToastData } from "./Toast";

/*
  S7 Final draft (JPG 7, mobile M5).
  - The full resume: the text the user checked in S2, with the phone and email
    (hiding them only changed what was sent for checking), plus the new lines
    under their role / project, top or end (S6 choice).
  - New lines are highlighted (green; related work blue) in the PREVIEW only.
    "Highlight new lines" turns that off. The PDF and Copy text never have it.
  - Download PDF: made in the browser (lib/resume/pdf.ts), never sent anywhere.
*/

type FinalDraftStepProps = {
  cards: Card[];
  places: Places;
  resumeText: string; // the text checked in S2 (with contact details)
  placement: Placement;
  headingRef: Ref<HTMLHeadingElement>;
  quietDownload: boolean; // true while the feedback popup will say "PDF downloaded" itself (D3 #2)
  onBack: () => void; // mobile back arrow → S6
  onDownloaded: () => void; // S8 feedback
};

export default function FinalDraftStep({ cards, places, resumeText, placement, headingRef, quietDownload, onBack, onDownloaded }: FinalDraftStepProps) {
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
  async function copyText() {
    try {
      await navigator.clipboard.writeText(built.plain);
      showToast(TOASTS.copied);
    } catch {
      // Some browsers block the clipboard. Try the older way once, then say so.
      showToast(copyTheOldWay(built.plain) ? TOASTS.copied : TOASTS.copyFailed);
    }
  }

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
  const toggle = hasNew && (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-secondary">
      <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} className="h-4 w-4 accent-[var(--action-primary)]" />
      {FINAL.highlight}
    </label>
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

      <div className="mx-auto w-full max-w-[792px] px-4 pb-16 pt-4 sm:pt-0">
        {/* Mobile bar (M5): back, file name, ATS pill; then the two buttons */}
        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={onBack}
            aria-label={FINAL.back}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle text-primary"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <p className="min-w-0 truncate text-base font-medium text-primary">{fileName}</p>
          <span className="shrink-0 rounded-full border border-shown px-2.5 py-0.5 text-sm text-success">{FINAL.atsShort}</span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:hidden">
          <Button variant="outline" onClick={copyText} className="h-11">
            {FINAL.copyText}
          </Button>
          <Button variant="confirm" onClick={download} aria-busy={making || undefined} className="h-11">
            {making ? FINAL.making : FINAL.downloadPdf}
          </Button>
        </div>
        {toggle && <div className="mt-4 sm:hidden">{toggle}</div>}

        {/* Desktop bar (JPG 7) */}
        <div className="hidden flex-wrap items-center justify-between gap-3 sm:flex">
          <div className="flex min-w-0 items-center gap-4">
            <p className="truncate text-[15px] font-semibold text-primary">{fileName}</p>
            <span className="shrink-0 rounded-full border border-shown px-2.5 py-1 text-sm text-success">{FINAL.ats}</span>
          </div>
          <div className="flex items-center gap-6">
            {toggle}
            <Button variant="text" onClick={copyText}>
              {FINAL.copyText}
            </Button>
            {downloadButton}
          </div>
        </div>

        {/* The preview. It scrolls on its own on desktop, so it can be reached and scrolled by keyboard. */}
        <section
          aria-label={FINAL.previewLabel}
          tabIndex={0}
          className="enter-panel mt-5 rounded-xl border border-default bg-surface px-4 py-5 sm:mt-6 sm:max-h-[405px] sm:overflow-y-auto sm:px-6 sm:py-6"
        >
          <ResumePreview lines={built.lines} highlight={highlight} />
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

// The resume, drawn like the PDF: name, contact line, headings with a rule, roles in bold, bullets.
function ResumePreview({ lines, highlight }: { lines: ResumeLine[]; highlight: boolean }) {
  return (
    <div className="text-primary">
      {lines.map((l, i) => {
        switch (l.kind) {
          case "blank":
            return <div key={i} aria-hidden="true" className="h-2" />;
          case "name":
            return (
              <p key={i} className="text-xl font-medium">
                {l.text}
              </p>
            );
          case "contact":
            return (
              <p key={i} className="mt-1 text-xs text-secondary">
                {l.text}
              </p>
            );
          case "heading":
            return (
              <p key={i} className="mt-3 border-b border-primary pb-1 text-sm font-semibold">
                {l.text}
              </p>
            );
          case "role":
            return (
              <p key={i} className="mt-1 text-sm font-semibold">
                {l.text}
              </p>
            );
          case "text":
            return (
              <p key={i} className="text-sm">
                {l.text}
              </p>
            );
          case "bullet":
            return <Bullet key={i} line={l} highlight={highlight} />;
        }
      })}
    </div>
  );
}

function Bullet({ line, highlight }: { line: ResumeLine; highlight: boolean }) {
  const related = line.isNew === "related";
  const on = highlight && !!line.isNew;
  // Highlight: green (related work: blue) wash + a line on the left. It fades when the toggle changes.
  const wash = on
    ? related
      ? "bg-related-work/10 border-related-work"
      : "bg-highlight border-shown"
    : "border-transparent";
  return (
    <p className={`my-0.5 flex gap-2 border-l-2 py-0.5 pl-2 text-sm transition-colors duration-200 motion-reduce:transition-none ${wash}`}>
      {on ? (
        <span className={`shrink-0 pt-px text-[10px] font-semibold tracking-wide ${related ? "text-related-work" : "text-success"}`}>
          {related ? FINAL.relatedTag : FINAL.newTag}
        </span>
      ) : (
        <span aria-hidden="true" className="shrink-0">
          {line.bullet}
        </span>
      )}
      <span>{line.text}</span>
    </p>
  );
}
