// POST /api/requirements — Stage 1. Receives ONLY the job post.
// Answers with the requirements (after the never-invent guard), or an error kind.
import {
  addMissedRequirements,
  dropDuplicateBlockers,
  guardRequirements,
  skippedLinesAsJobPost,
  uncoveredRequirementLines,
} from "@/lib/ai/guard";
import { checkMode, deviceFrom, isOurFault, refundCheck, startCheck, withDevice } from "@/lib/ai/checks";
import { withDeadline } from "@/lib/ai/deadline";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { countLater } from "@/lib/ai/metrics";
import { isSampleJobPost } from "@/components/s1Copy";
import { AiError, askRequirements, toAiError } from "@/lib/ai/run";
import { MAX_JOB_POST_CHARS, RequirementsRequest } from "@/lib/ai/schemas";
import { timed, track, trackAll } from "@/lib/ai/track";

// Runs on Node.js (the default; this project's cacheComponents setting forbids a `runtime` line).
export const maxDuration = 120; // seconds (Vercel; Hobby with Fluid compute allows up to 300). See lib/ai/deadline.ts

/*
  Each call here starts a NEW check (lib/ai/checks.ts):
  - demo (the sample) or live (own input, AI_MODE=live). Own input in demo mode → "demo_only".
  - a live check is counted (5 per browser, 40 for everyone, per day in India time).
  - if it then fails on our side, the check is given back.
  The answer carries the check ID; stage 2 and the gap chat need it.
*/
export async function POST(request: Request) {
  const device = deviceFrom(request); // the browser's random ID (cookie), or a new one
  let checkId: string | undefined;
  try {
    const { jobPost, resumeIsSample = false, mock = "" } = await readRequest(request, RequirementsRequest);
    if (jobPost.length > MAX_JOB_POST_CHARS) throw new AiError("too_large");

    const mode = checkMode(jobPost, resumeIsSample, mock); // before counting: demo_only is free
    const check = await startCheck(device.id, mode); // may refuse: limit_device / limit_global
    checkId = check.checkId;
    const live = mode === "live";
    // Anonymous counts, after the answer is sent. The sample has its own count (never mixed).
    if (live) countLater("checks_started", { device: device.id });
    else if (isSampleJobPost(jobPost) && resumeIsSample) countLater("sample_checks_started", { device: device.id });

    // The AI calls are cancelled if the user presses stop, or when the request's time is up.
    const signal = withDeadline(request);
    const answer = await timed("requirements", () => askRequirements(jobPost, mock, signal, live));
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
        const retry = await timed("requirements_reask", () => askRequirements(skippedLinesAsJobPost(missed), mock, signal, live));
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
    return withDevice(Response.json({ ok: true, requirements: result.requirements, blockers, checkId, demo: !live }), device);
  } catch (error) {
    // Our side failed (not a stop by the person): give the check back.
    if (!request.signal.aborted && isOurFault(toAiError(error).kind)) await refundCheck(checkId);
    return withDevice(errorResponse(error), device);
  }
}
