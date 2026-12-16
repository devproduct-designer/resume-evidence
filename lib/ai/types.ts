// Shared shapes for the AI checks. Used by the server routes AND the browser,
// so nothing in this file may touch the API key or the SDK.

// One requirement from the job post (after the never-invent guard).
export type Requirement = {
  id: string; // "r1", "r2"… given by our code, not by the AI
  requirement: string; // short name, in the job post's own words
  jobPostLine: string; // the exact job-post text it came from (shown by "Why?")
  mustHave: boolean; // only true if the job post says "must have" / "required"
};

// Location, work authorisation, level. Shown above the gaps, never counted.
export type Blocker = {
  kind: "location" | "work_authorisation" | "level";
  jobPostLine: string;
};

// The 4 card statuses from CLAUDE.md. "related" is only set later, in the gap loop.
export type CardStatus = "shown" | "related" | "needs_input" | "not_shown";

// Why it's a gap, from the AI (see CLAUDE.md). The status comes from it in code.
export type GapCategory = "profile_normal" | "soft_skill" | "other_field_with_hint" | "other_field_no_hint";

export type Card = Requirement & {
  status: CardStatus;
  gapCategory: GapCategory | null; // null for Shown cards and missing answers
  // The resume line that hints at it (other_field_with_hint), checked to be real.
  // DATA ONLY: never shown in the UI (Dev's rule).
  hintLine: string | null;
  resumeLine: string | null; // Shown: the resume line, word for word
  // A resume line with the same kind of work (AI "related"). FOR EVALS ONLY:
  // v1 never shows it on a card (CLAUDE.md). Needs-input cards just ask.
  suggestion: string | null;
};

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
export type MatchResult = { cards: Card[]; fit: Fit };

// What can go wrong, as the browser sees it.
// busy → X1 screen · timeout → "That took too long" · the rest → X1 too.
export type ErrorKind = "busy" | "timeout" | "bad_answer" | "too_large" | "bad_request";
