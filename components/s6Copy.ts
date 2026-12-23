/*
  Copy for S6 (resume ready), S7 (final draft) and S8 (feedback).
  From the Figma JPGs 6a–6d, 7, 8a, 8b and M5, with Dev's approved changes (D3)
  marked. Copy rules: no "please", no "successfully".
*/

const lines = (n: number) => (n === 1 ? "1 line" : `${n} lines`);

// ---------- S6 Resume ready (JPG 6a–6d) ----------
export const READY = {
  titleBefore: "Your resume is ",
  titleGreen: "ready", // green word (text/success, CLAUDE.md green text rule)
  subtitle: "Every new line uses only what you told me.", // CLAUDE.md fixed string
  // 6a / 6d; 6b gets the same "· x of y shown" (D3 #8: the same numbers everywhere)
  added: (n: number, shown: number, total: number) => `${lines(n)} added · ${shown} of ${total} shown`,
  unchanged: "Your resume stays as it was.", // 6c
  unchangedNote: (shown: number, total: number) => `No new lines added · ${shown} of ${total} shown`, // 6c
  notAnswered: (n: number) =>
    n === 1 ? "1 gap not answered. I didn't add anything for it." : `${n} gaps not answered. I didn't add anything for them.`, // 6b
  legend: { shown: "Shown", related: "Related work added", needsInput: "Needs your input", notShown: "Not shown" }, // D3 #7
  // Small legend under the bar when the full one isn't shown (Dev, 19 Dec): text, not colour only.
  legendLabel: "Bar colours",
  shortLegend: { shown: "Shown", related: "Related work added", needsInput: "Not answered", notShown: "Not shown" },
  relatedNote: "Related work", // screen readers: the blue tick can't be seen
  change: "Change", // D3 #5: text button, not a pencil icon
  editLabel: "Edit this line",
  cancel: "Cancel",
  saveLine: "Save line",
  backToGaps: "Back to gaps",
  seeUpdated: "See my updated resume",
  seeResume: "See my resume", // D3 #9: 0 lines added, nothing was updated
};

// ---------- S7 Final draft (JPG 7, M5) ----------
export const FINAL = {
  subtitle: "Next: download it and apply", // JPG 7
  // Dev, 19 Dec: "readable", never a score or a "pass" (CLAUDE.md)
  ats: "ATS-readable format",
  atsInfoLabel: "About ATS-readable format",
  atsInfo: "Single column, selectable text, standard headings: the format ATS tools read most reliably.",
  highlight: "Highlight new lines", // v2 (no JPG)
  copyText: "Copy text",
  copyNew: "Copy new lines", // only the added lines, under their role (Dev, 23 Dec)
  copyNewHint: "Want your own layout? Copy the new lines into your resume.",
  downloadPdf: "Download PDF", // CLAUDE.md fixed string
  making: "Making your PDF…",
  newTag: "NEW",
  relatedTag: "RELATED",
  back: "Back to the summary", // mobile back arrow (M5), screen readers
  backLink: "Back", // desktop text link under the preview (Dev, not in JPG 7)
  previewLabel: "Preview of your resume",
  newOnTop: "New lines on top", // Dev 18 Dec: one switch on S7 (on = top of the role, off = end)
};

// Toasts (CLAUDE.md fixed strings) and the two new error messages (Dev D5)
export const TOASTS = {
  copied: "Copied",
  downloaded: "PDF downloaded",
  pdfFailed: "Couldn't make the PDF. Try again.",
  copyFailed: "Couldn't copy. Select the text and copy it.",
};

// ---------- S8 Feedback (JPG 8a, 8b) ----------
export const FEEDBACK = {
  downloaded: "PDF downloaded", // D3 #1 (JPG: "Resume downloaded successfully")
  title: "Did this feel honest and useful?",
  scaleQuestion: "On a scale from 1 to 5, how would you rate your results?",
  low: "1 Not useful",
  high: "5 Very useful",
  commentLabel: "Anything we should fix?",
  optional: "(Optional)",
  commentPlaceholder: "Tell us what felt off or helpful…", // D3 #4 (v2)
  emailLabel: "Email (optional), if you're okay with us contacting you about your experience",
  emailPlaceholder: "you@example.com",
  privacy: "Your feedback goes only to the person building this tool.", // D3 #3 (v2)
  skip: "Skip",
  send: "Send",
  errors: {
    rating: "Pick a number from 1 to 5.", // new
    email: "Enter a valid email, or leave it empty.", // new
  },
  sending: "Sending…",
  // Feedback storage (Dev, 18 Dec)
  failed: "Couldn't send your feedback. Try again.",
  limit: "Thanks, we've got your feedback for today.",
  // 8b
  thanks: "Thank you",
  thanksBody: "It helps me make this tool more honest and useful",
  checkAnother: "Check another job post",
  close: "Close",
};
