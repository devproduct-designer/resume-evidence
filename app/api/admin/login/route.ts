// POST /api/admin/login — the password for /admin (lib/admin/auth.ts).
import { z } from "zod";
import { clientIp, sessionCookie, signIn } from "@/lib/admin/auth";
import { errorResponse, readRequest } from "@/lib/ai/http";

const LoginRequest = z.object({ password: z.string().max(500) }).strict();
const STATUS = { wrong: 401, locked: 429, down: 503, not_configured: 503 };

export async function POST(request: Request) {
  try {
    const { password } = await readRequest(request, LoginRequest); // our own site only
    const login = await signIn(password, clientIp(request.headers));
    if (login.result !== "ok") return Response.json({ ok: false, error: login.result }, { status: STATUS[login.result] });
    const response = Response.json({ ok: true });
    response.headers.append("Set-Cookie", sessionCookie(login.token));
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
