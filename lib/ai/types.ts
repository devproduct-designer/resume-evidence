// Shared shapes for the AI checks. Used by the server routes AND the browser,
// so nothing in this file may touch the API key or the SDK.

// One requirement from the job post (after the never-invent guard).
export type Requirement = {
  id: string; // "r1", "r2"… given by our code, not by the AI
  requirement: string; // short name, in the job post's own words
  jobPostLine: string; // the exact job-post text it came from (shown by "Job post line")
  mustHave: boolean; // only true if the job post says "must have" / "required"
};

// Location, work authorisation, level. Shown above the gaps, never counted.
export type Blocker = {
  kind: "location" | "work_authorisation" | "level";
  jobPostLine: string;
  // The words inside jobPostLine that say it ("On-site, Berlin"), so S4 can show
  // "Location — On-site, Berlin" instead of the whole job title. "" if the AI's
  // words were not found in the line (then S4 shows the whole line).
  detail?: string;
};

// The 4 card statuses from CLAUDE.md. "related" is only set later, in the gap loop.
export type CardStatus = "shown" | "related" | "needs_input" | "not_shown";

// What kind of requirement a gap is, from the AI (see CLAUDE.md). The status comes from it in code.
export type GapCategory = "soft_skill" | "profile_normal" | "named_item" | "job_field_core" | "other";

export type Card = Requirement & {
  status: CardStatus;
  gapCategory: GapCategory | null; // null for Shown cards and missing answers
  // The resume line that hints at a named item, checked to be real.
  // DATA ONLY: never shown in the UI (Dev's rule).
  hintLine: string | null;
  resumeLine: string | null; // Shown: the resume line, word for word
  // A resume line with the same kind of work (AI "related"). FOR EVALS ONLY:
  // v1 never shows it on a card (CLAUDE.md). Needs-input cards just ask.
  suggestion: string | null;
  // ---- Set only in the gap loop (S5), never by the AI checks ----
  // The line the user accepted with "Looks right ✓" (their own words). Shown with the green highlight.
  addedLine?: string;
  // The resume role it goes under, e.g. "Northstar Retail (2022–Present)". "" when the resume has one role.
  addedRole?: string;
  // 1, 2, 3… in the order lines were added (added lines come first on the board, JPG 5d).
  addedOrder?: number;
};

// ---------- Gap loop (S5) ----------

// How the user answered the first question: "I've used it" / "Similar work" / "Type something else".
export type GapPath = "used" | "similar" | "other";

// The questions for one gap. From the AI, or the fixed fallback when the AI can't answer.
export type GapQuestions = {
  question: string; // "Have you worked with Tableau?"
  followUps: string[]; // 1–2 questions after "I've used it"
  similarQuestion: string; // after "Similar work"
};

/*
  What the draft step returns (the server ran the never-invent guard on it):
  - ok: a clean English line, checked. "via" says which try passed.
  - needs_edit: no try passed the guard. The edit box opens for the user's own English.
  - declined: "Type something else" and the answer says they haven't done it.
  - need_more: too little in the answer ("Hey", "ok"), or the AI wrote an empty line.
    The browser asks "Tell me a bit more…" and keeps the answer in the box.
*/
export type DraftResult =
  | { outcome: "ok"; line: string; leftOut: string[]; status: "shown" | "related"; via: "first" | "redraft" | "translate" }
  | { outcome: "needs_edit" }
  | { outcome: "declined" }
  | { outcome: "need_more" };

/*
  Does the resume fit this kind of job? From stage 2. Never changes a card's
  status and never blocks results (like the blocker flags).
  showFieldNote is decided by our code: fields don't match AND the profile is
  clear (never for freshers / unclear profiles). S4 shows the note at the top.
*/
export type Fit = {
  currentRole: string;
  profileClear: boolean;
  resumeField: string;
  jobField: string;
  fieldsMatch: boolean;
  showFieldNote: boolean;
};

export type RequirementsResult = { requirements: Requirement[]; blockers: Blocker[] };
/*
  A place in the resume where a new line can go: a work role or a project.
  label: the button text ("Northstar Retail (2022–Present)", or a project name).
  parts: the exact resume text it was built from (title, company, dates / the
  project name). Every part is real resume text (checked by guard.ts), so S6
  can find the place in the resume and put the line under it.
*/
export type Place = { label: string; parts: string[] };

// roles / projects: checked to be real resume text. Projects are used only when there is no role (Dev D2).
export type MatchResult = { cards: Card[]; fit: Fit; roles: Place[]; projects: Place[] };

// What can go wrong, as the browser sees it.
// busy (the AI is really busy) → X1 "Too many requests" · timeout → "That took too long"
// too_large → shown in place · everything else → X1 "Something went wrong on our side".
// unexpected: the network failed, or the server's answer wasn't one we know.
// Limits (lib/ai/checks.ts):
//   limit_device  this browser used today's 5 free checks · limit_global  everyone's 40 are used
//   demo_only     own input while the app runs in demo (mock) mode
//   check_invalid stage 2 / gap chat without a valid check of this browser
//   gap_limit     30 gap-chat AI requests in this check
//   check_expired the check ID is unknown (2h unused, or given back): start a new check
//   feedback_limit  3 feedback from this browser today: nothing saved
//   feedback_failed the feedback couldn't be saved (database down): never pretend it was
export type ErrorKind =
  | "busy"
  | "timeout"
  | "bad_answer"
  | "too_large"
  | "bad_request"
  | "unexpected"
  | "limit_device"
  | "limit_global"
  | "demo_only"
  | "check_invalid"
  | "gap_limit"
  | "check_expired"
  | "feedback_limit"
  | "feedback_failed";
export const ERROR_KINDS: readonly ErrorKind[] = [
  "busy",
  "timeout",
  "bad_answer",
  "too_large",
  "bad_request",
  "unexpected",
  "limit_device",
  "limit_global",
  "demo_only",
  "check_invalid",
  "gap_limit",
  "check_expired",
  "feedback_limit",
  "feedback_failed",
];
