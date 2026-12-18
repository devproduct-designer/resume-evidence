// GET /api/health — is the limits database reachable? {"limits":"ok"} or {"limits":"down"}.
// One cheap PING. No user data, no counts. Never cached.
import { limitsHealth } from "@/lib/ai/checks";

export async function GET(request: Request) {
  // Reading the request makes Next.js run this at request time, never prerendered
  // at build (Next 16 docs: route handlers + Cache Components).
  void request.url;
  const limits = await limitsHealth();
  return Response.json({ limits }, { headers: { "Cache-Control": "no-store" } });
}
