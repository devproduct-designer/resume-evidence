// POST /api/requirements — Stage 1. Receives ONLY the job post.
// Answers with the requirements (after the never-invent guard), or an error kind.
import { guardRequirements, uncoveredRequirementLines } from "@/lib/ai/guard";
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
    const { requirements, blockers, rejections } = guardRequirements(jobPost, answer);
    trackAll(rejections); // anonymous counts only

    // Coverage: requirement lines the AI skipped. The number only, never the lines.
    // Blocker lines (location, visa, level) count as covered.
    const quoted = [...requirements, ...blockers].map((r) => r.jobPostLine);
    track("requirement_lines_uncovered", uncoveredRequirementLines(jobPost, quoted).length);

    // Nothing usable left after the guard: treat as a bad answer.
    if (requirements.length === 0) throw new AiError("bad_answer");
    return Response.json({ ok: true, requirements, blockers });
  } catch (error) {
    return errorResponse(error);
  }
}
