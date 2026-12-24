// POST /api/admin/exclude — { excluded: true } leaves this browser out of the counts
// from now on, { excluded: false } counts it again (lib/ai/excluded.ts). The only thing /admin can write; past counts don't change.
import { z } from "zod";
import { isSignedIn, sessionFrom } from "@/lib/admin/auth";
import { deviceFrom, withDevice } from "@/lib/ai/checks";
import { setExcluded } from "@/lib/ai/excluded";
import { errorResponse, readRequest } from "@/lib/ai/http";

const ExcludeRequest = z.object({ excluded: z.boolean() }).strict();

export async function POST(request: Request) {
  if (!isSignedIn(sessionFrom(request))) return Response.json({ ok: false, error: "signed_out" }, { status: 401 });
  try {
    const { excluded } = await readRequest(request, ExcludeRequest); // our own site only
    const device = deviceFrom(request); // this browser's random ID, or a new one
    try {
      await setExcluded(device.id, excluded);
    } catch {
      return Response.json({ ok: false, error: "down" }, { status: 503 });
    }
    return withDevice(Response.json({ ok: true }), device);
  } catch (error) {
    return errorResponse(error);
  }
}
