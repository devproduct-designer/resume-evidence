// POST /api/event — anonymous counts sent from the browser (lib/ai/metrics.ts).
// Only names from the list below are accepted. The check ID is used only to skip
// demo checks (and to count gap_filled_first once per check); it is never logged.
import { z } from "zod";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { countLater, isDemoCheck, isLiveCheck } from "@/lib/ai/metrics";
import { track } from "@/lib/ai/track";

/*
  - wrong_match: "Not a match?" on a Shown card (decision D9, point 4)
  - gap_filled_first: the first "Looks right ✓" in a check
  - downloads: a PDF downloaded
*/
const BrowserEvent = z
  .object({
    event: z.enum(["wrong_match", "gap_filled_first", "downloads"]),
    checkId: z.string().max(40).optional(),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const { event, checkId } = await readRequest(request, BrowserEvent);
    // The sample (demo) is never counted (design rule 12).
    if (isLiveCheck(checkId)) {
      track(event);
      countLater(event, event === "gap_filled_first" ? { once: checkId } : {});
    } else if (isDemoCheck(checkId) && event === "downloads") {
      countLater("sample_downloads"); // the sample's own count, never mixed with real downloads
    }
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
