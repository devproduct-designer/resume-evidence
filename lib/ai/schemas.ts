import { z } from "zod";
import { MAX_REQUIREMENTS } from "./limits";

/*
  zod describes the SHAPE of data, like a form with required fields.
  The same shape is sent to the AI (structured outputs), so its answer always
  has these fields. Content is NOT trusted: guard.ts checks every quoted line.
*/

// ---------- What the AI answers ----------

// Stage 1: requirements from the job post.
export const RequirementsAnswer = z.object({
  requirements: z.array(
    z.object({
      requirement: z.string(),
      job_post_line: z.string(),
      must_have: z.boolean(),
    }),
  ),
  blockers: z.array(
    z.object({
      kind: z.enum(["location", "work_authorisation", "level"]),
      job_post_line: z.string(),
      detail: z.string(), // the few words inside job_post_line that say it, e.g. "On-site, Berlin". Checked by code.
    }),
  ),
});
export type RequirementsAnswer = z.infer<typeof RequirementsAnswer>;

// What KIND of requirement a gap is: a fact, not a status. Code turns it into a status (guard.ts gapStatus).
export const GAP_CATEGORIES = ["soft_skill", "profile_normal", "named_item", "job_field_core", "other"] as const;

// Stage 2: who the resume is for (profile), then one match per requirement.
export const MatchAnswer = z.object({
  profile: z.object({
    current_role: z.string(), // the current designation as written, "" if none
    profile_clear: z.boolean(), // false for freshers / unclear profiles
    resume_field: z.string(), // e.g. "warehouse operations"
    job_field: z.string(), // e.g. "recruitment and compliance"
    fields_match: z.boolean(),
  }),
  matches: z.array(
    z.object({
      requirement_id: z.string(),
      // The AI only says if a line shows it. needs_input / not_shown are set by CODE from the category.
      status: z.enum(["shown", "related", "gap"]),
      resume_line: z.string(), // "" when there is no line
      gap_category: z.enum(GAP_CATEGORIES), // for every requirement (fallback if a quoted line is rejected)
      hint_line: z.string(), // named_item only: the resume line that hints at it, "" otherwise. Checked by code.
    }),
  ),
});
export type MatchAnswer = z.infer<typeof MatchAnswer>;

// ---------- What the browser sends to our routes ----------

export { MAX_JOB_POST_CHARS, MAX_RESUME_CHARS, MAX_REQUIREMENTS } from "./limits";

// "mock" picks a saved answer (tests only). See mock.ts.
const mock = z.string().max(40).optional();

export const RequirementsRequest = z.object({
  jobPost: z.string().min(1),
  mock,
});

export const MatchRequest = z.object({
  resume: z.string().min(1),
  requirements: z
    .array(
      z.object({
        id: z.string().max(10),
        requirement: z.string().max(300),
        jobPostLine: z.string().max(2_000),
        mustHave: z.boolean(),
      }),
    )
    .min(1)
    .max(MAX_REQUIREMENTS),
  mock,
});
