// POST /api/match — Stage 2. Called only after the privacy answer.
// Receives the reviewed resume text (phone/email already replaced by [hidden]
// in the browser if the user chose Hide) and the requirements from stage 1.
import { checkResumeFits, deviceFrom, isOurFault, refundCheck, verifyCheck, withDevice } from "@/lib/ai/checks";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { withDeadline } from "@/lib/ai/deadline";
import { matchAll } from "@/lib/ai/matching";
import { AiError, toAiError } from "@/lib/ai/run";
import { MAX_RESUME_CHARS, MatchRequest } from "@/lib/ai/schemas";
import { timed, track, trackAll } from "@/lib/ai/track";

// Runs on Node.js (the default; this project's cacheComponents setting forbids a `runtime` line).
export const maxDuration = 120; // seconds (Vercel; Hobby with Fluid compute allows up to 300). See lib/ai/deadline.ts

// Needs the check ID from stage 1, from this same browser (else 403).
export async function POST(request: Request) {
  const device = deviceFrom(request);
  let checkId: string | undefined;
  try {
    const body = await readRequest(request, MatchRequest);
    const { resume, requirements, mock = "" } = body;
    const { mode } = await verifyCheck(body.checkId, device.id);
    checkId = body.checkId;
    checkResumeFits(mode, resume, mock); // a "demo" check must really use the sample resume
    if (resume.length > MAX_RESUME_CHARS) throw new AiError("too_large");

    // Groups of ~5 requirements at the same time, each checked by the guard, then merged:
    // cards, field match, and the roles / projects a new line can go under (S5).
    const { result, rejections } = await timed("match", () =>
      matchAll(resume, requirements, mock, withDeadline(request), mode === "live"),
    );
    trackAll(rejections); // anonymous counts only
    if (result.fit.showFieldNote) track("field_note_shown");

    return withDevice(Response.json({ ok: true, ...result }), device);
  } catch (error) {
    // Our side failed: give the check back ("Try again" then starts a new check).
    if (!request.signal.aborted && isOurFault(toAiError(error).kind)) await refundCheck(checkId);
    return withDevice(errorResponse(error), device);
  }
}
