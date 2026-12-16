// Size limits, shared by the browser (checks early, no request sent) and the
// server (checks again, never trusts the browser). Characters, not words.
export const MAX_JOB_POST_CHARS = 40_000;
export const MAX_RESUME_CHARS = 30_000;
export const MAX_REQUIREMENTS = 40;
