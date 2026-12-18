// POST /api/match — Stage 2. Called only after the privacy answer.
// Receives the reviewed resume text (phone/email already replaced by [hidden]
// in the browser if the user chose Hide) and the requirements from stage 1.
import { guardMatches, guardProjects, guardRoles, toFit } from "@/lib/ai/guard";
import { checkResumeFits, deviceFrom, isOurFault, refundCheck, verifyCheck, withDevice } from "@/lib/ai/checks";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { AiError, askMatches, toAiError } from "@/lib/ai/run";
import { MAX_RESUME_CHARS, MatchRequest } from "@/lib/ai/schemas";
import { track, trackAll } from "@/lib/ai/track";

// Runs on Node.js (the default; this project's cacheComponents setting forbids a `runtime` line).
export const maxDuration = 60; // seconds (Vercel)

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

    const answer = await askMatches(resume, requirements, mock, request.signal, mode === "live");
    // Every quoted line is checked against exactly the text that was sent.
    const { cards, rejections } = guardMatches(resume, requirements, answer);
    trackAll(rejections); // anonymous counts only

    // Field match: data only (no screen yet). Never changes a status.
    const fit = toFit(answer.profile);
    if (fit.showFieldNote) track("field_note_shown");

    // Roles for the S5 question "Which role should this go under?": real resume text only.
    const { roles, rejected } = guardRoles(resume, answer.roles);
    track("role_rejected", rejected);
    // Projects: the places for new lines when there is no role (Dev D2). Real resume text only.
    const projects = guardProjects(resume, answer.projects);
    track("project_rejected", projects.rejected);

    return withDevice(Response.json({ ok: true, cards, fit, roles, projects: projects.places }), device);
  } catch (error) {
    // Our side failed: give the check back ("Try again" then starts a new check).
    if (!request.signal.aborted && isOurFault(toAiError(error).kind)) await refundCheck(checkId);
    return withDevice(errorResponse(error), device);
  }
}
