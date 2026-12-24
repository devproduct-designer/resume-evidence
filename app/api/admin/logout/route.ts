// POST /api/admin/logout — deletes the session cookie of this browser (lib/admin/auth.ts).
import { z } from "zod";
import { endedSessionCookie } from "@/lib/admin/auth";
import { errorResponse, readRequest } from "@/lib/ai/http";

export async function POST(request: Request) {
  try {
    await readRequest(request, z.object({}).strict()); // our own site only
    const response = Response.json({ ok: true });
    response.headers.append("Set-Cookie", endedSessionCookie());
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
