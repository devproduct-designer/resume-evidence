/*
  S4 results copy. Source of each line:
  JPG = Figma "Screen 3a Results" / "4b Everything shown" / M2–M3 (mobile)
  v2  = docs/design/prototype-v2.html
  Dev = Dev's decision in chat (logged in docs/design/design-changes.md)
*/

/*
  Field note: shown at the top of the results when the resume is for a
  different kind of role (fit.showFieldNote from /api/match). It does NOT
  block the results, like the blocker flags. Never shown for freshers or
  unclear profiles (decided in code, lib/ai/guard.ts toFit).
*/
export const FIELD_NOTE = {
  title: "Your resume is for a different kind of role than this job.",
  body: "I tailor your resume to a job post, using only what you've done. I don't rewrite it for a new field. For a closer match, use a resume that fits this role.",
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// ---------- Chat (left column on desktop, the whole screen on mobile) ----------
export const CHAT = {
  label: "Results", // JPG: small bot line above the message
  // JPG 3a. The bold part is passed separately so it can be <strong>.
  shownBefore: "Your resume already shows ",
  shownBold: (shown: number, total: number) => `${shown} of the ${total}`,
  shownAfter: " requirements using your exact words.",
  // JPG 4b (full stop added)
  allShownBold: (total: number) => `all ${total}`,
  allShownAfter: " requirements using your exact words. Nothing to add.",
  allShownMobile: "Nothing to add.", // mobile: the summary card above already says "6 of 6" (Dev)
  // JPG 4c: Shown is 1/4 of the total or less (Dev's rule)
  fewShownAfter: " requirements. This role may not be a close fit.",
  fewShownMobile: "This role may not be a close fit.",
  fewShownQuestion: "You can still fill the gaps you've really worked on, or try another job post.",
  fillMyGaps: "Fill my gaps",
  tryAnotherPost: "Try another post",
  // Blocker in the chat (Dev #1: the job-post line itself, nothing guessed about the resume)
  notePrefix: "Note:",
  // Location blocker in the chat (Dev, 19 Dec): plain text, with the job post's own words.
  // The board flag keeps its icon + text, so the two look different.
  locationNote: (words: string) => `One thing to check: this job is ${words}.`,
  note: (words: string) => ` the job post says “${words}”`,
  // JPG 3a; full requirement name (Dev #8), "gap" when there is only one
  startQuestion: (gaps: number, name: string) => `Let's fill the ${plural(gaps, "gap")}. Start with ${name}?`,
  pickDifferent: "Pick a different gap",
  startWith: (name: string) => `Start with ${name}`,
  // JPG 4b
  allShownQuestion: "Want to see your resume or download it as is?",
  buildMyResume: "Build my resume",
};

// ---------- Summary card ----------
export const SUMMARY = {
  titleBefore: "Your resume already shows ", // JPG; the count is kept on one line
  titleCount: (shown: number, total: number) => `${shown} of ${total}`,
  shown: "Shown", // JPG legend
  related: "Related work added", // same words as the board and S6
  needsInput: "Needs your input", // Dev: the same words everywhere
  notShown: "Not shown",
  // v2 copy (Dev #7). "on the left" only where the chat IS on the left (desktop).
  nextGap: (name: string, desktop: boolean) =>
    `Next step: Answer short questions ${desktop ? "on the left" : "in the chat"} for ${name}.`,
  nextDone: "Next step: Download it and apply.",
  nextBuild: "Next step: Build your resume when you're ready.",
  nextFewShown: "Next step: Pick a gap you have real experience with.", // JPG 4c (full stop added)
  viewBoard: "View board", // JPG M2
};

// ---------- Board ----------
export const BOARD = {
  blockerPrefix: "Check before applying:", // JPG; then "Location — On-site, Berlin." (Dev)
  blockerKind: { location: "Location", work_authorisation: "Work authorisation", level: "Level" },
  needsInputShort: "Needs input", // mobile tab (Dev)
  needsInput: "Needs your input", // section titles (shown in capitals, like the JPG)
  notShown: "Not shown",
  related: "Related work added",
  shown: "Shown",
  // Empty sections (v2)
  noGaps: "No gaps left.",
  none: "None.",
  noneShown: "None shown yet.",
  viewAll: (n: number) => `View all (${n})`, // JPG
  sheetTitle: "Evidence board", // JPG M3
  closeSheet: "Close board",
};

// ---------- One card ----------
export const CARD = {
  mustHave: "Must have", // JPG pill (Dev #6)
  notShownPill: "Not shown", // JPG pill
  // Accessible names (the arrow and the Not shown row have no visible words)
  addThis: (name: string) => `Add this: ${name}`,
  doneThis: (name: string) => `I've done this: ${name}`,
  why: "Job post line", // CLAUDE.md D9 (Dev renamed "Why?" in S5)
  hideWhy: "Hide job post line",
  whyFrom: "From the job post:",
  wrong: "Not a match?", // CLAUDE.md D9 (Dev renamed "This is wrong" in S5)
  movedToNeedsInput: "Moved to Needs your input. I'll ask you about it.", // toast (Dev)
};

// Header (JPG 3a), green: a finishing action
export const IM_DONE = "I'm done, build my resume";
