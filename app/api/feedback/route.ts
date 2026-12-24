// POST /api/feedback — saves the S8 feedback (lib/ai/feedback.ts).
// Same own-site check as the other routes. Only rating, comment, email, date
// and source (sample / own) are saved.
import { z } from "zod";
import { deviceFrom, withDevice } from "@/lib/ai/checks";
import { saveFeedback } from "@/lib/ai/feedback";
import { errorResponse, readRequest } from "@/lib/ai/http";
import { countLater, isLiveCheck } from "@/lib/ai/metrics";
import { AiError } from "@/lib/ai/run";
import { EMAIL_PATTERN, FEEDBACK_COMMENT_MAX, FEEDBACK_EMAIL_MAX } from "@/lib/feedbackRules";

const FeedbackRequest = z
  .object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(FEEDBACK_COMMENT_MAX).optional(),
    email: z.string().max(FEEDBACK_EMAIL_MAX).optional(),
    // Only to tell "sample" from "own". Not saved.
    checkId: z.string().max(40).optional(),
  })
  .strict();

export async function POST(request: Request) {
  const device = deviceFrom(request); // only for the 3-per-day limit and excluded browsers; never saved with the feedback
  try {
    const body = await readRequest(request, FeedbackRequest);
    const comment = body.comment?.trim() || undefined;
    const email = body.email?.trim() || undefined;
    if (email && !EMAIL_PATTERN.test(email)) throw new AiError("bad_request");
    const own = isLiveCheck(body.checkId);
    await saveFeedback(device.id, { rating: body.rating, comment, email, source: own ? "own" : "sample" });
    if (own) countLater("feedback_sent", { device: device.id }); // the sample is never counted
    return withDevice(Response.json({ ok: true }), device);
  } catch (error) {
    return withDevice(errorResponse(error), device);
  }
}
