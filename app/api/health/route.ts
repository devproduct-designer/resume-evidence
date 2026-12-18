// GET /api/health — is the limits database reachable? {"limits":"ok"} or {"limits":"down"}
// ({"limits":"down","reason":"not_configured"} on Vercel without the Upstash settings).
// One cheap PING. No user data, no counts. Never cached.
import { limitsHealth } from "@/lib/ai/checks";

export async function GET(request: Request) {
  // Reading the request makes Next.js run this at request time, never prerendered
  // at build (Next 16 docs: route handlers + Cache Components).
  void request.url;
  return Response.json(await limitsHealth(), { headers: { "Cache-Control": "no-store" } });
}
