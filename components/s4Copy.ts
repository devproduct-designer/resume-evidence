/*
  S4 results copy (Dev's wording). S4 isn't built yet: these are ready for it.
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
