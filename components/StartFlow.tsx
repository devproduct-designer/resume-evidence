"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { countStatuses } from "@/lib/ai/counts";
import AppHeader from "./AppHeader";
import BotLine from "./BotLine";
import CheckingStep, { type CheckResults, type ContactChoice } from "./CheckingStep";
import { setDemoRunning } from "./DemoStrip";
import { sendEvent } from "@/lib/ai/api";
import FlowBoundary from "./FlowBoundary";
import FlowChip from "./FlowChip";
import JobPostChip from "./JobPostChip";
import JobPostStep from "./JobPostStep";
import ProgressBar from "./ProgressBar";
import FeedbackPopup from "./FeedbackPopup";
import FinalDraftStep from "./FinalDraftStep";
import ReadyStep from "./ReadyStep";
import ResultsStep from "./ResultsStep";
import ResumeStep from "./ResumeStep";
import ReviewTextStep from "./ReviewTextStep";
import StartOverDialog from "./StartOverDialog";
import UnreadablePdfStep from "./UnreadablePdfStep";
import { readPdfText } from "./pdfText";
import {
  ERRORS,
  SAMPLE_JOB_POST,
  SAMPLE_RESUME,
  checkJobPost,
  checkPdfFile,
  jobPostTitle,
} from "./s1Copy";
import { S2_ERRORS } from "./s2s3Copy";
import type { Placement } from "@/lib/resume/build";

// Which screen is showing.
type Screen =
  | "s1-job" // S1 step 1: paste the job post
  | "s1-resume" // S1 step 2: paste resume or upload a PDF
  | "s2-reading" // reading the PDF (a moment)
  | "s2-review" // S2a: check the text read from the PDF
  | "s2-unreadable" // S2c: no text could be read
  | "s3" // checking
  | "s4" // results + gap loop (S5)
  | "s6" // resume ready
  | "s7"; // final draft + Download PDF

/*
  What to bring back if the page crashes: a copy of the person's own input and
  results, kept in this browser tab's memory only (never stored or sent).
*/
type Snapshot = {
  jobPost: string;
  resumeText: string;
  checkedText: string;
  resumeLabel: string;
  results: CheckResults | null;
  placement: Placement;
  feedbackSeen: boolean;
};

/*
  The flow inside its safety net. The copy lives HERE, outside the part that can
  crash, so "Your job post and resume are still here" is true.
  First crash → "Try again" goes back to the results, with every added line.
  Crashes again → back to the resume step with both texts filled in (the results
  may be what crashes it).
*/
export default function StartFlow() {
  const latest = useRef<Snapshot | null>(null);
  const crashes = useRef(0);
  const [restore, setRestore] = useState<Snapshot | null>(null);
  const remember = useCallback((snapshot: Snapshot) => {
    latest.current = snapshot;
  }, []);

  function handleRetry() {
    crashes.current++;
    const saved = latest.current;
    setRestore(saved && crashes.current > 1 ? { ...saved, results: null } : saved);
  }

  return (
    <FlowBoundary onRetry={handleRetry}>
      <Flow restore={restore} onChange={remember} />
    </FlowBoundary>
  );
}

// The whole flow S1 → S2 → S3 → S4/S5 → S6 → S7.
// This component remembers everything ("state") and passes it down to each screen.
// Nothing is sent or saved anywhere: it all stays in this browser tab.
function Flow({ restore, onChange }: { restore: Snapshot | null; onChange: (snapshot: Snapshot) => void }) {
  const [screen, setScreen] = useState<Screen>(
    restore?.results ? "s4" : restore?.jobPost && restore.resumeText ? "s1-resume" : "s1-job",
  );

  // S1
  const [jobPost, setJobPost] = useState(restore?.jobPost ?? "");
  const [jobPostError, setJobPostError] = useState<string | null>(null);
  const [resumeText, setResumeText] = useState(restore?.resumeText ?? "");
  const [resumeError, setResumeError] = useState<string | null>(null);

  // S2 (PDF only)
  const [pdfName, setPdfName] = useState<string | null>(null);
  const [pdfText, setPdfText] = useState(""); // text read from the PDF, editable
  const [pastedText, setPastedText] = useState(""); // S2c paste box
  const [s2Error, setS2Error] = useState<string | null>(null);
  const readToken = useRef(0); // ignores a PDF read that finishes after the user left
  // Pencil pressed: change the job post or resume in place (job post box shows too).
  const [editing, setEditing] = useState(false);
  const [readingInPlace, setReadingInPlace] = useState(false); // new PDF read into the same box

  // S3
  const [checkedText, setCheckedText] = useState(restore?.checkedText ?? ""); // the exact text being checked
  const [resumeLabel, setResumeLabel] = useState(restore?.resumeLabel ?? "");
  const [contactChoice, setContactChoice] = useState<ContactChoice>(null);
  const [checkRun, setCheckRun] = useState(0); // new number = fresh check
  const [mock, setMock] = useState(""); // testing only: ?mock=… picks a saved AI answer

  // S4: the checked cards (changed by "Not a match?" and the gap loop), blocker flags and field match
  const [results, setResults] = useState<CheckResults | null>(restore?.results ?? null);
  // S6: where new lines go, asked once for all of them (Dev). Kept if the user goes back to the gaps.
  const [placement, setPlacement] = useState<Placement>(restore?.placement ?? "top");
  // S8: the feedback popup opens after the first download only. "Seen" is never reset
  // (not even by Start over), so it shows once per visit.
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackSeen, setFeedbackSeen] = useState(restore?.feedbackSeen ?? false);

  const [startOverOpen, setStartOverOpen] = useState(false);

  // Keep the crash copy up to date: the resume text the person sees or edits right now.
  const currentResume =
    screen === "s2-review" ? pdfText : screen === "s2-unreadable" ? pastedText : checkedText || resumeText;
  useEffect(() => {
    onChange({ jobPost, resumeText: currentResume, checkedText, resumeLabel, results, placement, feedbackSeen });
  }, [onChange, jobPost, currentResume, checkedText, resumeLabel, results, placement, feedbackSeen]);

  // Keyboard users: when the screen changes, move focus to the new heading.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeadingNext = useRef(false);
  useEffect(() => {
    if (focusHeadingNext.current) {
      headingRef.current?.focus();
      focusHeadingNext.current = false;
    }
  }, [screen]);

  function goTo(next: Screen) {
    focusHeadingNext.current = true;
    setScreen(next);
  }

  // ---------- S1 step 1 ----------

  function handleJobPostNext() {
    const error = checkJobPost(jobPost);
    setJobPostError(error);
    if (error) return false;
    setJobPost(jobPost.trim());
    goTo("s1-resume");
    return true;
  }

  function handleJobPostSample() {
    setJobPost(SAMPLE_JOB_POST);
    setJobPostError(null);
  }

  function handleChangeJobPost() {
    setJobPostError(null);
    goTo("s1-job");
  }

  // ---------- S1 step 2 ----------

  function handleResumeSample() {
    setResumeText(SAMPLE_RESUME);
    setResumeError(null);
  }

  // A PDF was picked or dropped: check it, then read its text (S2).
  function handleFile(file: File) {
    const error = checkPdfFile(file);
    setResumeError(error);
    if (error) return;

    setPdfName(file.name);
    setS2Error(null);
    goTo("s2-reading");

    const token = ++readToken.current;
    readPdfText(file).then((result) => {
      if (token !== readToken.current) return; // user moved on meanwhile
      if (result.ok) {
        setPdfText(result.text);
        goTo("s2-review");
      } else {
        setPastedText(""); // never fill in sample text here
        goTo("s2-unreadable");
      }
    });
  }

  // Pasted resume: skip S2, go straight to checking.
  function handleCheckResume() {
    if (!resumeText.trim()) {
      setResumeError(ERRORS.resumeEmpty);
      return false;
    }
    setResumeError(null);
    setPdfName(null);
    startChecking(resumeText.trim(), "Resume text");
    return true;
  }

  // ---------- S2 ----------

  // "Looks good, check": one confirm for everything on the screen.
  function handleConfirmPdfText() {
    let ok = true;
    if (editing) {
      const error = checkJobPost(jobPost);
      setJobPostError(error);
      if (error) ok = false;
    }
    if (!pdfText.trim()) {
      setS2Error(S2_ERRORS.pasteEmpty);
      ok = false;
    } else {
      setS2Error(null);
    }
    if (!ok) return false;
    setJobPost(jobPost.trim());
    startChecking(pdfText.trim(), pdfName ?? "Resume text");
    return true;
  }

  function handleUsePastedText() {
    if (!pastedText.trim()) {
      setS2Error(S2_ERRORS.pasteEmpty);
      return false;
    }
    startChecking(pastedText.trim(), pdfName ?? "Resume text");
    return true;
  }

  // "Upload a different PDF" / "Try another PDF": the file picker opened straight
  // away. Read the new PDF into the same review box, on this same screen.
  function handleFileInPlace(file: File) {
    const error = checkPdfFile(file);
    setS2Error(error);
    if (error) return;

    if (screen !== "s2-review") goTo("s2-review");
    setReadingInPlace(true);
    const token = ++readToken.current;
    readPdfText(file).then((result) => {
      if (token !== readToken.current) return; // user moved on meanwhile
      setReadingInPlace(false);
      setPdfName(file.name);
      if (result.ok) {
        setPdfText(result.text);
      } else {
        setPastedText(""); // never fill in sample text here
        goTo("s2-unreadable"); // v2 state kept: paste the text instead
      }
    });
  }

  // Pencil on the chip (S2 or S3): stop checking and change things in place.
  // The text being checked goes back into the review box; nothing is lost.
  function handleEdit() {
    readToken.current++; // cancel a PDF read still running
    setReadingInPlace(false);
    if (screen === "s3" || screen === "s4") setPdfText(checkedText);
    if (screen === "s2-unreadable") setPdfText(pastedText);
    setJobPostError(null);
    setS2Error(null);
    setEditing(true);
    if (screen !== "s2-review") goTo("s2-review");
  }

  // ---------- S3 ----------

  function startChecking(text: string, label: string) {
    setEditing(false);
    setCheckedText(text);
    setResumeLabel(label);
    setContactChoice(null);
    setResults(null);
    setDemoRunning(false); // until stage 1 says this check is a demo (the sample)
    setCheckRun((n) => n + 1);
    // For testing: ?mock=busy / credits / bad_json / slow / invented (match-… for stage 2)
    // picks a saved AI answer. Only works while the server is in mock mode.
    // The older ?preview=too-long still works (same as ?mock=slow).
    const params = new URLSearchParams(window.location.search);
    setMock(params.get("preview") === "too-long" ? "slow" : (params.get("mock") ?? ""));
    goTo("s3");
  }

  /*
    Limit screen / "Demo mode works only with the sample": "Try a sample" puts
    the sample job post and sample resume in the boxes and goes back to the
    job post step (Dev, 18 Dec). Their own text is replaced; they press Next
    and "Check my resume" as usual.
  */
  function handleTrySampleFromCheck() {
    readToken.current++;
    setJobPost(SAMPLE_JOB_POST);
    setJobPostError(null);
    setResumeText(SAMPLE_RESUME);
    setResumeError(null);
    setPdfName(null);
    setPdfText("");
    setPastedText("");
    setS2Error(null);
    setEditing(false);
    setReadingInPlace(false);
    setDemoRunning(false);
    goTo("s1-job");
  }

  // ---------- S4 ----------

  // Checking finished: show the results. useCallback keeps the same function
  // between renders, so CheckingStep's "all done" timer isn't restarted.
  const handleResults = useCallback((checked: CheckResults) => {
    setResults(checked);
    focusHeadingNext.current = true;
    setScreen("s4");
  }, []);

  // "Build your resume" / "I'm done, build my resume" → S6. The gap loop stays as it is (Back to gaps).
  function handleBuild() {
    goTo("s6");
  }

  // S7 → S8: first download opens the feedback popup (it says "PDF downloaded" itself).
  function handleDownloaded() {
    if (results) sendEvent("downloads", results.checkId); // anonymous count, never the sample
    if (feedbackSeen) return;
    setFeedbackSeen(true);
    setFeedbackOpen(true);
  }

  // S8 "Check another job post": keep the resume (the checked text), start again from the job post.
  function handleCheckAnother() {
    const resume = checkedText;
    setFeedbackOpen(false);
    handleConfirmStartOver();
    setResumeText(resume);
  }

  // ---------- Start over ----------

  function handleConfirmStartOver() {
    readToken.current++;
    setJobPost("");
    setJobPostError(null);
    setResumeText("");
    setResumeError(null);
    setPdfName(null);
    setPdfText("");
    setPastedText("");
    setS2Error(null);
    setCheckedText("");
    setResumeLabel("");
    setContactChoice(null);
    setResults(null);
    setPlacement("top");
    setFeedbackOpen(false);
    setEditing(false);
    setReadingInPlace(false);
    setStartOverOpen(false);
    setDemoRunning(false);
    goTo("s1-job");
  }

  // ---------- Screens ----------

  const isS1 = screen === "s1-job" || screen === "s1-resume";
  // Green "I'm done" in the header: on S4/S5 while a gap still needs input (not JPG 4b, gone in 5d).
  const showDone = screen === "s4" && results !== null && countStatuses(results.cards).needsInput > 0;

  return (
    <>
      <AppHeader
        onStartOver={isS1 ? undefined : () => setStartOverOpen(true)}
        onDone={showDone ? handleBuild : undefined}
      />

      <main className="flex flex-1 flex-col">
        {/*
          S4/S5 stays mounted (only hidden) while S6/S7 show, so "Back to gaps"
          returns to the same chat, with nothing lost.
        */}
        {results && (screen === "s4" || screen === "s6" || screen === "s7") && (
          // min-h-0: lets the desktop S4 grid fit the screen (see data-fit-screen)
          <div hidden={screen !== "s4"} className="flex min-h-0 flex-1 flex-col">
            {/* S4: full width, two columns on desktop (Figma 3a), chat + board sheet on mobile. */}
            <ResultsStep
              cards={results.cards}
              blockers={results.blockers}
              fit={results.fit}
              places={{ roles: results.roles, projects: results.projects }}
              mock={mock}
              checkId={results.checkId}
              resumeLabel={resumeLabel}
              headingRef={screen === "s4" ? headingRef : undefined}
              onCardsChange={(cards) => setResults({ ...results, cards })}
              onEdit={handleEdit}
              onStartOver={() => setStartOverOpen(true)}
              onBuild={handleBuild}
              onNewCheck={() => startChecking(checkedText, resumeLabel)}
            />
          </div>
        )}
        {screen === "s6" && results ? (
          <ReadyStep
            cards={results.cards}
            headingRef={headingRef}
            onCardsChange={(cards) => setResults({ ...results, cards })}
            onBack={() => goTo("s4")}
            onNext={() => goTo("s7")}
          />
        ) : screen === "s7" && results ? (
          <FinalDraftStep
            cards={results.cards}
            places={{ roles: results.roles, projects: results.projects }}
            resumeText={checkedText}
            placement={placement}
            onPlacement={setPlacement}
            headingRef={headingRef}
            quietDownload={!feedbackSeen}
            onBack={() => goTo("s6")}
            onDownloaded={handleDownloaded}
          />
        ) : screen === "s4" ? null : isS1 ? (
          // flex-1 + flex-col: this area fills all the height between header and footer.
          // max-w 532px = 500px content (Figma) + 16px side padding on each side.
          <div className="mx-auto flex w-full max-w-[532px] flex-1 flex-col px-4 pt-12 sm:pt-[84px]">
            <ProgressBar step={screen === "s1-job" ? 1 : 2} totalSteps={2} />

            {screen === "s1-job" ? (
              <>
                {/*
                  Two flexible spacers share the free space around the card
                  in the same ratio as Figma 1a (123px above : 303px below).
                  So the card sits at the same "optical centre" on any screen height.
                  min-h-12 (48px) stops the card touching the footer on short screens;
                  then the page scrolls instead.
                */}
                <div aria-hidden="true" className="min-h-12 grow-123" />
                <JobPostStep
                  value={jobPost}
                  error={jobPostError}
                  headingRef={headingRef}
                  onChange={setJobPost}
                  onTrySample={handleJobPostSample}
                  onNext={handleJobPostNext}
                />
                <div aria-hidden="true" className="min-h-12 grow-303" />
              </>
            ) : (
              <div className="mt-6 flex flex-col gap-4 pb-12 sm:mt-[42px] sm:pb-16">
                <JobPostChip title={jobPostTitle(jobPost)} onChange={handleChangeJobPost} />
                <ResumeStep
                  value={resumeText}
                  error={resumeError}
                  headingRef={headingRef}
                  onChange={setResumeText}
                  onFile={handleFile}
                  onTrySample={handleResumeSample}
                  onSubmit={handleCheckResume}
                />
              </div>
            )}
          </div>
        ) : (
          // S2 and S3: chip on the right, conversation column on the left (Figma 2a–3c).
          <div className="mx-auto w-full max-w-[820px] px-4 pb-12 pt-6 sm:pb-16 sm:pt-[35px]">
            <FlowChip
              resumeLabel={screen === "s3" ? resumeLabel : (pdfName ?? resumeLabel)}
              onEdit={handleEdit}
            />

            <div className="mt-6 sm:mt-20">
              {screen === "s2-reading" && (
                <section>
                  <h1
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-base text-primary focus:outline-none"
                  >
                    Check your resume text
                  </h1>
                  <div role="status">
                    <BotLine className="mt-4">Reading your PDF...</BotLine>
                  </div>
                </section>
              )}

              {screen === "s2-review" && (
                <ReviewTextStep
                  value={pdfText}
                  error={s2Error}
                  headingRef={headingRef}
                  hasPdf={pdfName !== null}
                  reading={readingInPlace}
                  onChange={setPdfText}
                  onFile={handleFileInPlace}
                  onConfirm={handleConfirmPdfText}
                  jobPost={
                    editing
                      ? { value: jobPost, error: jobPostError, onChange: setJobPost }
                      : undefined
                  }
                />
              )}

              {screen === "s2-unreadable" && (
                <UnreadablePdfStep
                  value={pastedText}
                  error={s2Error}
                  headingRef={headingRef}
                  onChange={setPastedText}
                  onTryAnother={handleFileInPlace}
                  onUseText={handleUsePastedText}
                />
              )}

              {screen === "s3" && (
                <CheckingStep
                  key={checkRun} // a new key starts a fresh check
                  jobPost={jobPost}
                  resumeText={checkedText}
                  contactChoice={contactChoice}
                  mock={mock}
                  headingRef={headingRef}
                  onContactChoice={setContactChoice}
                  onJobPostChange={setJobPost}
                  onResumeChange={setCheckedText}
                  onDone={handleResults}
                  onCheckMode={setDemoRunning}
                  onTrySample={handleTrySampleFromCheck}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* S8: sits on top of S7 without blocking it */}
      {feedbackOpen && screen === "s7" && (
        <FeedbackPopup checkId={results?.checkId ?? ""} onClose={() => setFeedbackOpen(false)} onCheckAnother={handleCheckAnother} />
      )}

      <StartOverDialog
        open={startOverOpen}
        onCancel={() => setStartOverOpen(false)}
        onConfirm={handleConfirmStartOver}
      />
    </>
  );
}
