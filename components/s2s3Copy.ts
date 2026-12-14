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

// Checked in the browser only. The resume text is never changed here.
export function findContactDetails(text: string): ContactDetails {
  const phone = (text.match(PHONE_LIKE) ?? []).some((match) => {
    const realDigits = (match.match(/\d/g) ?? []).length;
    const digitsOrX = (match.match(/[\dXx]/g) ?? []).length;
    // 9–15 digits: long enough to be a phone, short enough not to be a list of years.
    return realDigits >= 2 && digitsOrX >= 9 && digitsOrX <= 15;
  });
  return { phone, email: EMAIL.test(text) };
}

// "Your resume includes your phone number and email."
export function contactQuestion({ phone, email }: ContactDetails): string {
  if (phone && email) return "Your resume includes your phone number and email.";
  if (phone) return "Your resume includes your phone number.";
  return "Your resume includes your email.";
}

// ---------- S3 checking steps ----------

/*
  TODO(AI): PLACEHOLDER ONLY.
  These steps are driven by a timer in CheckingStep.tsx, not by real work.
  When the AI backend exists, replace the timer with the real stages it reports,
  and use the real number of requirements it finds (CLAUDE.md: no fake animation).
*/
export const PLACEHOLDER_STEP_MS = 1500; // time between placeholder steps
export const CHECK_TIMEOUT_MS = 60_000; // after this, show "That took too long"
export const PREVIEW_TIMEOUT_MS = 3_000; // used with ?preview=too-long

// Placeholder count: lines in the job post that start like a list item.
// TODO(AI): replace with the real number of requirements from the backend.
export function placeholderRequirementCount(jobPost: string): number {
  return jobPost.split("\n").filter((line) => /^\s*([•\-*]|\d+[.)])\s+/.test(line)).length;
}

export function checkingSteps(requirementCount: number) {
  return [
    {
      active: "Pulling requirements from the job post...",
      done:
        requirementCount > 0
          ? `Pulled ${requirementCount} requirements from the job post`
          : "Pulled the requirements from the job post",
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
}
