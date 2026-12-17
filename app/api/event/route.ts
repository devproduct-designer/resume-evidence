// POST /api/event — anonymous counts sent from the browser.
// Only names from the list below are accepted, and nothing else is read:
// no card text, no resume, no job post, no id. The log line is just {event, n: 1}.
import { z } from "zod";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { track } from "@/lib/ai/track";

// "wrong_match": the person pressed "This is wrong" on a Shown card (decision D9, point 4).
const BrowserEvent = z.object({ event: z.enum(["wrong_match"]) }).strict();

export async function POST(request: Request) {
  try {
    const { event } = await readRequest(request, BrowserEvent);
    track(event);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
