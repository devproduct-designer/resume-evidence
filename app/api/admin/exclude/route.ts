// POST /api/admin/exclude — leaves this browser out of the counts from now on
// (lib/ai/excluded.ts). The only thing /admin can write; past counts don't change.
import { z } from "zod";
import { isSignedIn, sessionFrom } from "@/lib/admin/auth";
import { deviceFrom, withDevice } from "@/lib/ai/checks";
import { excludeDevice } from "@/lib/ai/excluded";
import { errorResponse, readRequest } from "@/lib/ai/http";

export async function POST(request: Request) {
  if (!isSignedIn(sessionFrom(request))) return Response.json({ ok: false, error: "signed_out" }, { status: 401 });
  try {
    await readRequest(request, z.object({}).strict()); // our own site only
    const device = deviceFrom(request); // this browser's random ID, or a new one
    try {
      await excludeDevice(device.id);
    } catch {
      return Response.json({ ok: false, error: "down" }, { status: 503 });
    }
    return withDevice(Response.json({ ok: true }), device);
  } catch (error) {
    return errorResponse(error);
  }
}
