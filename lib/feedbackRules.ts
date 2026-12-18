// Feedback rules shared by the popup (browser) and /api/feedback (server).
export const FEEDBACK_COMMENT_MAX = 1000; // characters
export const FEEDBACK_EMAIL_MAX = 254; // the longest a real email address can be
export const FEEDBACK_PER_DAY = 3; // per browser, per day (India time)
// Something@something.something, no spaces. Simple on purpose.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
