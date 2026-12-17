// POST /api/match — Stage 2. Called only after the privacy answer.
// Receives the reviewed resume text (phone/email already replaced by [hidden]
// in the browser if the user chose Hide) and the requirements from stage 1.
import { guardMatches, guardProjects, guardRoles, toFit } from "@/lib/ai/guard";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { AiError, askMatches } from "@/lib/ai/run";
import { MAX_RESUME_CHARS, MatchRequest } from "@/lib/ai/schemas";
import { track, trackAll } from "@/lib/ai/track";

// Runs on Node.js (the default; this project's cacheComponents setting forbids a `runtime` line).
export const maxDuration = 60; // seconds (Vercel)

export async function POST(request: Request) {
  try {
    const { resume, requirements, mock = "" } = await readRequest(request, MatchRequest);
    if (resume.length > MAX_RESUME_CHARS) throw new AiError("too_large");

    const answer = await askMatches(resume, requirements, mock, request.signal);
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

    return Response.json({ ok: true, cards, fit, roles, projects: projects.places });
  } catch (error) {
    return errorResponse(error);
  }
}
