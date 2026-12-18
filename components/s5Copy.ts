/*
  S5 gap loop copy. Source of each line:
  JPG = Figma 4a / 4d / 4e / 4f / 5a–5d / M4
  v2  = docs/design/prototype-v2.html
  CLAUDE.md = fixed strings
  Dev = Dev's decision in chat (logged in docs/design/design-changes.md)
*/

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

// ---------- Chat ----------
export const GAP = {
  changeAnswer: "Change answer", // pencil next to the picked quick reply (Dev, 3b)
  newMessage: "New message", // desktop: shown with "↓" when the person scrolled up (Dev, 19 Dec)
  // JPG 4a "Gap 1 of 3: Tableau". A Not shown card opened with "I've done this" shows only its name (Dev, G).
  label: (n: number, of: number, name: string) => `Gap ${n} of ${of}: ${name}`,
  fromJobPost: "From the job post:", // Dev decision 4 (not in the JPG)
  replies: {
    used: "I've used it",
    similar: "Similar work",
    havent: "I haven't done this",
    other: "Type something else",
  },
  loadingQuestion: "Reading the job post line…", // screen readers only, while the questions load

  // Follow-ups (JPG 4a / 4d / 5a)
  followUpLabel: "Follow-up questions (1–2 quick answers)", // JPG 4a
  similarLabel: "Similar work", // JPG 4d
  otherLabel: "Your own words", // v2 eyebrow
  otherQuestion: "Tell me in your own words.", // label for the box (JPG 5a placeholder below)
  otherPlaceholder: "Tell me in your own words…", // JPG 5a
  placeholder: "Give me a brief about it…", // JPG 4a, fixed for every box (Dev, F)
  roleQuestion: "Which role should this go under?", // JPG 4a, buttons instead of a box (Dev, A)
  projectQuestion: "Which project should this go under?", // no role in the resume (Dev D2)
  noProject: "None of these", // → the line goes in Skills (Dev D2)
  draftLine: "Draft line", // JPG 4a (Dev, B: the same everywhere)
  relatedDraft: "Related work draft", // JPG 4d
  send: "Send", // JPG 5a
  errors: {
    empty: "Write a short answer before drafting.", // v2
    emptySimilar: "Describe your similar work before drafting.", // v2
    role: "Pick the role this goes under.", // new (Dev, A)
    project: "Pick the project this goes under.", // new (Dev D2)
    draftFailed: "Couldn't draft that. Try again.", // plan
    gapLimit: "You've reached the limit for this check. Start a new check to continue.", // Dev: 30 gap-chat requests per check
    tellMore: "Tell me a bit more: what did you do, and where?", // Dev: answer too short ("Hey", "ok")
  },

  // I haven't done this (JPG 5c)
  haventQuestion: "Have you done any similar work, project or course?",
  yesSimilar: "Yes, similar work",
  no: "No",
  declined: "Okay, I won't add it. It stays as Not shown.", // CLAUDE.md fixed string
  declinedSub: "You only claim what you've actually done.", // JPG 5c
  continue: "Continue", // JPG 5c

  // Drafting (JPG 4f; CLAUDE.md fixed string)
  drafting: "Using only what you told me…",
  stopDrafting: "Stop drafting", // stop icon (Dev, rule 9)

  // Draft (JPG 4a / 4e)
  draftLabel: "Drafted line in your own words.", // JPG 4a
  editLabel: "Draft line", // JPG 4e
  underlineNote: "Underlined words are yours.", // screen readers only (the underline can't be heard)
  leftOut: (items: string[]) => `I left out: ${items.join(", ")}.`, // Dev, C
  change: "Change",
  looksRight: "Looks right ✓", // CLAUDE.md fixed string
  cancel: "Cancel",
  saveLine: "Save line",
  editBox: "Edit the drafted line",
  // Dev's fallback, step 4. "Please" left out (CLAUDE.md copy rules).
  needsEdit: "I couldn't write this one cleanly. Write it in English, in your words.",
  editErrors: {
    empty: "Line cannot be empty.", // v2
    too_long: "Keep it to one line, under 300 characters.",
    not_english: "Write it in English, in your words.",
  },

  // Checkpoint every 5 gaps (Dev decision 2)
  checkpoint: (done: number, left: number) => `${done} done, ${left} left. Continue, or build your resume now?`,
  buildYourResume: "Build your resume", // JPG 5d (green)

  // End of the loop (JPG 5d, Dev H)
  allDoneLabel: (n: number) => (n === 1 ? "The gap is covered" : `All ${n} gaps covered`),
  allDoneTitle: (n: number) => (n === 1 ? "We've gone through the gap" : `We've gone through all ${n} gaps`),
  allDoneSub: (lines: number, related: number) => {
    if (lines === 0 && related === 0) return "No new lines were added."; // v2
    const l = `${lines} new ${plural(lines, "line", "lines")}`;
    const r = `${related} related ${plural(related, "line", "lines")}`;
    const what = lines && related ? `${l} and ${r}` : lines ? l : r;
    return `You added ${what} in your own words.`;
  },

  // Toasts (CLAUDE.md D9 #5)
  lineAdded: "Line added",
  undo: "Undo",
  lineRemoved: "Line removed.", // after Undo (new)
};

// ---------- Board ----------
export const GAP_BOARD = {
  answering: "Answering in chat", // JPG 4a
  editing: "Editing in chat", // JPG 4e
  allReviewed: "All gaps reviewed", // JPG 5d (empty Needs your input once the loop has started)
};

// ---------- Mobile bar during the loop (JPG M4, Dev E: Needs input added) ----------
export const GAP_BAR = {
  counts: (shown: number, needs: number, notShown: number) => `Shown ${shown} · Needs input ${needs} · Not shown ${notShown}`,
  viewBoard: "View board",
};
