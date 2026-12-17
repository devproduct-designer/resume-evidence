// POST /api/gap — Stage 3, the gap loop (S5). Two steps on one route:
// - "questions": the questions for one gap (sees the requirement + its job-post line only)
// - "draft": one resume line from the user's answers (sees the questions + answers only),
//   checked by the never-invent guard in code (lib/ai/drafting.ts).
// Nothing is stored. Only anonymous counts are logged.
import { draftLine } from "@/lib/ai/drafting";
import { checkQuestions } from "@/lib/ai/gapQuestions";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { AiError, askGapQuestions } from "@/lib/ai/run";
import { GapRequest } from "@/lib/ai/schemas";
import { track } from "@/lib/ai/track";

// Runs on Node.js (the default; this project's cacheComponents setting forbids a `runtime` line).
export const maxDuration = 60; // seconds (Vercel)

export async function POST(request: Request) {
  try {
    const body = await readRequest(request, GapRequest);
    const mock = body.mock ?? "";

    if (body.step === "questions") {
      const answer = await askGapQuestions(body.requirement, body.jobPostLine, mock, request.signal);
      const { questions, replaced } = checkQuestions(body.requirement, answer);
      track("gap_questions_replaced", replaced);
      return Response.json({ ok: true, questions });
    }

    // At least one answer with words in it.
    if (!body.qa.some((x) => x.answer.trim())) throw new AiError("bad_request");
    const result = await draftLine(body, mock, request.signal);
    return Response.json({ ok: true, result });
  } catch (error) {
    return errorResponse(error);
  }
}
