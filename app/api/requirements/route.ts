// POST /api/requirements — Stage 1. Receives ONLY the job post.
// Answers with the requirements (after the never-invent guard), or an error kind.
import {
  addMissedRequirements,
  dropDuplicateBlockers,
  guardRequirements,
  skippedLinesAsJobPost,
  uncoveredRequirementLines,
} from "@/lib/ai/guard";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { AiError, askRequirements } from "@/lib/ai/run";
import { MAX_JOB_POST_CHARS, RequirementsRequest } from "@/lib/ai/schemas";
import { track, trackAll } from "@/lib/ai/track";

// Runs on Node.js (the default; this project's cacheComponents setting forbids a `runtime` line).
export const maxDuration = 60; // seconds (Vercel)

export async function POST(request: Request) {
  try {
    const { jobPost, mock = "" } = await readRequest(request, RequirementsRequest);
    if (jobPost.length > MAX_JOB_POST_CHARS) throw new AiError("too_large");

    // request.signal: if the user presses stop, the AI call is cancelled too.
    const answer = await askRequirements(jobPost, mock, request.signal);
    const first = guardRequirements(jobPost, answer);
    trackAll(first.rejections); // anonymous counts only
    let result = { requirements: first.requirements, blockers: first.blockers };

    // Coverage: requirement lines the AI skipped (blocker lines count as covered).
    // Logged as a number only, never the lines.
    const skipped = (r: typeof result) =>
      uncoveredRequirementLines(jobPost, [...r.requirements, ...r.blockers].map((x) => x.jobPostLine));
    const missed = skipped(result);
    track("requirement_lines_uncovered", missed.length);

    // Re-ask ONCE, with only the skipped lines. If that fails, keep what we have.
    if (missed.length > 0) {
      try {
        // Same mock scenario as the first ask (mock mode only; live mode ignores it),
        // so a saved test state like "all-shown" stays as it is.
        const retry = await askRequirements(skippedLinesAsJobPost(missed), mock, request.signal);
        const merged = addMissedRequirements(jobPost, result, retry);
        trackAll(merged.rejections);
        result = { requirements: merged.requirements, blockers: merged.blockers };
      } catch (error) {
        if (request.signal.aborted) throw error; // the user pressed stop
        track("requirement_reask_failed");
      }
      track("requirement_lines_still_uncovered", skipped(result).length);
    }

    // A line is a card OR a blocker flag, never both.
    const { blockers, removed } = dropDuplicateBlockers(result.requirements, result.blockers);
    track("blocker_duplicate_removed", removed);

    // Nothing usable left after the guard: treat as a bad answer.
    if (result.requirements.length === 0) throw new AiError("bad_answer");
    return Response.json({ ok: true, requirements: result.requirements, blockers });
  } catch (error) {
    return errorResponse(error);
  }
}
