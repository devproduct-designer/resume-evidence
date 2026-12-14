"use client";

import { useEffect, useRef, useState } from "react";
import ProgressBar from "./ProgressBar";
import JobPostStep from "./JobPostStep";
import JobPostChip from "./JobPostChip";
import ResumeStep from "./ResumeStep";
import {
  ERRORS,
  SAMPLE_JOB_POST,
  SAMPLE_RESUME,
  checkJobPost,
  checkPdfFile,
  jobPostTitle,
} from "./s1Copy";

// S1: step 1 (job post) → step 2 (resume).
// This component remembers everything ("state") and passes it down to the cards.
// Nothing is sent or saved anywhere: it all stays in the browser tab.
export default function StartFlow() {
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1
  const [jobPost, setJobPost] = useState("");
  const [jobPostError, setJobPostError] = useState<string | null>(null);

  // Step 2
  const [resumeText, setResumeText] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Keyboard users: when the step changes, move focus to the new card's heading.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeadingNext = useRef(false);
  useEffect(() => {
    if (focusHeadingNext.current) {
      headingRef.current?.focus();
      focusHeadingNext.current = false;
    }
  }, [step]);

  function goToStep(next: 1 | 2) {
    focusHeadingNext.current = true;
    setStep(next);
  }

  // ---------- Step 1 actions ----------

  function handleJobPostNext() {
    const error = checkJobPost(jobPost);
    setJobPostError(error);
    if (error) return false;
    setJobPost(jobPost.trim());
    goToStep(2);
    return true;
  }

  function handleJobPostSample() {
    setJobPost(SAMPLE_JOB_POST);
    setJobPostError(null);
  }

  function handleChangeJobPost() {
    setJobPostError(null);
    setNotice(null);
    goToStep(1);
  }

  // ---------- Step 2 actions ----------

  function handleResumeChange(value: string) {
    setResumeText(value);
    setNotice(null);
  }

  function handleFile(file: File) {
    const error = checkPdfFile(file);
    setResumeError(error);
    setNotice(null);
    setResumeFile(error ? null : file);
  }

  function handleRemoveFile() {
    setResumeFile(null);
    setNotice(null);
  }

  function handleResumeSample() {
    setResumeText(SAMPLE_RESUME);
    setResumeError(null);
    setNotice(null);
  }

  function handleCheckResume() {
    if (!resumeText.trim() && !resumeFile) {
      setResumeError(ERRORS.resumeEmpty);
      setNotice(null);
      return false;
    }
    setResumeError(null);
    setNotice("Next screen coming soon");
    return true;
  }

  return (
    // flex-1 + flex-col: this area fills all the height between header and footer.
    // max-w 532px = 500px content (Figma) + 16px side padding on each side.
    <div className="mx-auto flex w-full max-w-[532px] flex-1 flex-col px-4 pt-12 sm:pt-[84px]">
      <ProgressBar step={step} totalSteps={2} />

      {step === 1 ? (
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
        <div className="mt-10 flex flex-col gap-4 pb-16 sm:mt-[42px]">
          <JobPostChip
            title={jobPostTitle(jobPost)}
            onChange={handleChangeJobPost}
          />
          <ResumeStep
            value={resumeText}
            fileName={resumeFile?.name ?? null}
            error={resumeError}
            notice={notice}
            headingRef={headingRef}
            onChange={handleResumeChange}
            onFile={handleFile}
            onRemoveFile={handleRemoveFile}
            onTrySample={handleResumeSample}
            onSubmit={handleCheckResume}
          />
        </div>
      )}
    </div>
  );
}
