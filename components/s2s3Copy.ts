// Copy and small helpers for S2 (check PDF text) and S3 (checking).
// Copy comes from the JPGs; where a JPG has none, from prototype-v2.

export const S2_ERRORS = {
  pasteEmpty: "Paste your resume text before checking.", // v2
};

// ---------- Contact details (privacy question in S3) ----------

// Finds an email address, e.g. name@example.com
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;

// Finds something that looks like a phone number: starts with + or a digit,
// then digits, spaces, dots, dashes or brackets. "X" counts as a hidden digit
// (like "+91 98XXX XXXXX" in the sample).
const PHONE_LIKE = /\+?\d[\dXx\s().-]{6,}[\dXx]/g;

export type ContactDetails = { phone: boolean; email: boolean };

// 9–15 digits: long enough to be a phone, short enough not to be a list of years.
function isPhone(match: string): boolean {
  const realDigits = (match.match(/\d/g) ?? []).length;
  const digitsOrX = (match.match(/[\dXx]/g) ?? []).length;
  return realDigits >= 2 && digitsOrX >= 9 && digitsOrX <= 15;
}

// Checked in the browser only. The resume text is never changed here.
export function findContactDetails(text: string): ContactDetails {
  const phone = (text.match(PHONE_LIKE) ?? []).some(isPhone);
  return { phone, email: EMAIL.test(text) };
}

/*
  "Hide while checking": runs in the browser BEFORE the resume is sent, so the
  AI never sees the phone number or email. The user's own text isn't changed;
  the final resume still has them.
  "Delhi · +91 98XXX XXXXX · riya@mail.com" → "Delhi · [hidden] · [hidden]"
*/
export const HIDDEN = "[hidden]";
export function hideContactDetails(text: string): string {
  return text
    .replace(new RegExp(EMAIL.source, "gi"), HIDDEN)
    .replace(PHONE_LIKE, (match) => (isPhone(match) ? HIDDEN : match));
}

// "Your resume includes your phone number and email."
export function contactQuestion({ phone, email }: ContactDetails): string {
  if (phone && email) return "Your resume includes your phone number and email.";
  if (phone) return "Your resume includes your phone number.";
  return "Your resume includes your email.";
}

// ---------- S3 checking steps ----------

/*
  The steps follow the two real AI stages (lib/ai, app/api):
  stage 1 = requirements, stage 2 = matching. No fake timers.
*/
// Per stage; after this, show "That took too long". Longer than the server's own limits
// (lib/ai/deadline.ts), so the server answers first and can give the check back.
export const CHECK_TIMEOUT_MS = 125_000;
export const MOCK_SLOW_TIMEOUT_MS = 3_000; // testing: ?mock=slow shows "took too long" after 3s

// Job post over 40,000 characters (Dev's copy). Shown in place, job post editable.
export const JOB_POST_TOO_LONG =
  "This job post is too long to check. Remove the company info and benefits, and keep the role and requirements.";

// Resume over 30,000 characters (Dev's copy). Shown in place, resume editable.
export const RESUME_TOO_LONG =
  "This resume is too long to check. Remove older roles or extra sections, and keep your recent experience.";

// X1 (prototype-v2): ONLY when the AI is really busy (or credits finished).
export const X1_COPY = {
  title: "Too many requests",
  body: "Too many checks happened in a short time. Wait a moment and try again.",
  button: "Try again",
};

// Every other error (an answer we can't use, a network or server problem).
// Honest: we don't know it was "too many requests", so we don't say it (Dev, 18 Dec).
export const X1_UNEXPECTED_COPY = {
  title: "Couldn't finish the check",
  body: "Something went wrong on our side. Try again.",
  button: "Try again",
};

// The page itself crashed (FlowBoundary.tsx). Copy by Dev.
export const CRASH_COPY = {
  message: "Something went wrong on our side. Your job post and resume are still here.",
  button: "Try again",
};

/*
  Free-check limits (lib/ai/checks.ts). Shown in place of the checking steps;
  the job post and resume stay as they are. "Try a sample" puts the sample in
  both boxes and goes back to the job post step. NEW screen: Dev designs it later.
*/
export const LIMIT_COPY = {
  device: "You've used today's 5 free checks. Come back tomorrow, or try the sample anytime.",
  global: "Today's free checks are used up. Come back tomorrow, or try the sample anytime.",
  demoOnly: "Demo mode works only with the sample. Try a sample to see how it works.",
  button: "Try a sample",
};

// NEW state (Dev designs it later): the check ID expired (2h unused) or was given back.
// "Start a new check" keeps the job post and resume and runs a new, counted check.
export const CHECK_EXPIRED_COPY = {
  message: "This check has expired. Start a new check to continue.",
  // Dev, 18 Dec: keeping lines across checks is v2.
  note: "Lines you added in this check won't carry over.",
  button: "Start a new check",
};

/*
  REAL rules (keep these after the AI is wired):
  - Each step stays on screen at least this long, so people can read it.
    If a real stage finishes sooner, only its tick waits. Nothing else waits.
  - The next step slides in this long after the tick (keep in sync with
    --delay-next-step in app/globals.css). The 600ms counts from when it shows.
*/
export const MIN_STEP_VISIBLE_MS = 600;
export const STEP_ENTER_DELAY_MS = 150;
// A line's slide-in time (keep in sync with --duration-enter in app/globals.css).
// The running step starts typing after it; the privacy card gets focus after it.
export const ENTER_MS = 250;
// Running step text types at this speed. The ✓ done text appears instantly.
// Typing never delays a step: when the step finishes, the ✓ line replaces it at once.
export const TYPE_MS_PER_LETTER = 20;

/*
  The S3 steps, in this order:
  - Job post    — AI stage 1, sends the job post only (the resume is NOT sent).
  - Resume      — done in the browser: read the text and look for phone/email.
                  Nothing is sent anywhere.
  - Privacy     — ONLY if a phone number or email was found: waits for the answer.
  - Matching    — AI stage 2. Starts ONLY after the privacy answer.
  - Grouping    — our own code orders the gaps (must-haves first). Instant.
*/
export const CHECKING_LABEL = "Checking your resume";

export type CheckingStepCopy = { active: string; done: string; waiting?: boolean };

// The privacy row. "active" shows while the card is open (no shimmer: nothing is running).
export function privacyStep(choice: "hide" | "keep" | null): CheckingStepCopy {
  return {
    active: "Waiting for your answer...",
    done:
      choice === "keep"
        ? "Contact details kept as is"
        : "Contact details hidden while checking",
    waiting: true,
  };
}

// The steps before the privacy question (job post, resume) and after it (matching, grouping).
export function checkingSteps(requirementCount: number): {
  before: CheckingStepCopy[];
  after: CheckingStepCopy[];
} {
  const all = [
    {
      active: "Pulling requirements from the job post...",
      done:
        requirementCount > 0
          ? `Pulled ${requirementCount} ${requirementCount === 1 ? "requirement" : "requirements"} from the job post`
          : "Pulled the requirements from the job post",
    },
    {
      active: "Reading your resume...",
      done: "Read your resume",
    },
    {
      active: "Matching each requirement to your exact resume lines (no guessing)...",
      done: "Matched each requirement to your exact resume lines",
    },
    {
      active: "Grouping gaps so I can ask you one by one...",
      done: "Grouped gaps so I can ask you one by one",
    },
  ];
  return { before: all.slice(0, 2), after: all.slice(2) };
}

/*
  TODO (not built yet): wrong-file error.
  A cover letter uploaded as a resume is accepted today. Add a check that the
  text looks like a resume (e.g. has work history / dates / job titles) and,
  if not, say so and let the user pick another file. Copy to be decided with Dev.
*/
