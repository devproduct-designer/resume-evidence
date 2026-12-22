// POST /api/gap — Stage 3, the gap loop (S5). Two steps on one route:
// - "questions": the questions for one gap (sees the requirement + its job-post line only)
// - "draft": one resume line from the user's answers (sees the questions + answers only),
//   checked by the never-invent guard in code (lib/ai/drafting.ts).
// Nothing is stored. Only anonymous counts are logged.
import { draftLine } from "@/lib/ai/drafting";
import { checkQuestions } from "@/lib/ai/gapQuestions";
import { countGapCall, deviceFrom, verifyCheck, withDevice } from "@/lib/ai/checks";
import { withDeadline } from "@/lib/ai/deadline";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { AiError, askGapQuestions } from "@/lib/ai/run";
import { GapRequest } from "@/lib/ai/schemas";
import { timed, track } from "@/lib/ai/track";

// Runs on Node.js (the default; this project's cacheComponents setting forbids a `runtime` line).
export const maxDuration = 120; // seconds (Vercel; Hobby with Fluid compute allows up to 300). See lib/ai/deadline.ts

// Needs the check ID from stage 1, from this same browser (else 403).
// Live checks: at most 30 requests here (questions = 1, one draft = 1).
export async function POST(request: Request) {
  const device = deviceFrom(request);
  try {
    const body = await readRequest(request, GapRequest);
    const mock = body.mock ?? "";
    const { mode } = await verifyCheck(body.checkId, device.id);
    const live = mode === "live";
    const signal = withDeadline(request);

    if (body.step === "questions") {
      if (live) await countGapCall(body.checkId);
      const answer = await timed("gap_questions", () => askGapQuestions(body.requirement, body.jobPostLine, mock, signal, live));
      const { questions, replaced } = checkQuestions(body.requirement, answer);
      track("gap_questions_replaced", replaced);
      return withDevice(Response.json({ ok: true, questions }), device);
    }

    // At least one answer with words in it.
    if (!body.qa.some((x) => x.answer.trim())) throw new AiError("bad_request");
    if (live) await countGapCall(body.checkId);
    const result = await timed("gap_draft", () => draftLine(body, mock, signal, live));
    return withDevice(Response.json({ ok: true, result }), device);
  } catch (error) {
    return withDevice(errorResponse(error), device);
  }
}
