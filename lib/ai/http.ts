// SERVER ONLY. Small helpers shared by the two API routes.
import type { z } from "zod";
import { AiError, toAiError } from "./run";
import type { ErrorKind } from "./types";

// Whole request: up to a 30,000-character resume + 40 requirements, with room to spare.
// The job post and resume have their own, smaller limits (limits.ts).
const MAX_BODY_CHARS = 200_000;

// HTTP status for each error kind (the browser reads the JSON, not the status).
const STATUS: Record<ErrorKind, number> = {
  busy: 503,
  timeout: 504,
  bad_answer: 502,
  too_large: 413,
  bad_request: 400,
  unexpected: 500,
  limit_device: 429,
  limit_global: 429,
  demo_only: 403,
  check_invalid: 403,
  gap_limit: 429,
  check_expired: 403,
  feedback_limit: 429,
  feedback_failed: 503,
};

export function errorResponse(error: unknown): Response {
  const kind = toAiError(error).kind;
  return Response.json({ ok: false, error: kind }, { status: STATUS[kind] });
}

/*
  Read and check the request before any AI call:
  - it must come from our own site (stops other sites from spending our credits)
  - it must not be too big
  - it must have the right shape
*/
export async function readRequest<T extends z.ZodType>(request: Request, shape: T): Promise<z.infer<T>> {
  if (!isOwnSite(request.headers)) throw new AiError("bad_request");

  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) throw new AiError("too_large");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new AiError("bad_request");
  }
  const parsed = shape.safeParse(body);
  if (!parsed.success) throw new AiError("bad_request");
  return parsed.data;
}

/*
  Did this request come from a page on our own site? Stops other websites from
  making a visitor's browser call our routes (and spend our AI credits).
  - Sec-Fetch-Site: the BROWSER sets it, and a page can't change it.
    "same-origin" means our own page sent it → allowed.
    "cross-site" / "same-site" means another site sent it → only if Origin is ours.
  - Origin must match the host the browser used: X-Forwarded-Host behind a proxy
    like Vercel (its first value: proxies can add more), otherwise Host.
    Case doesn't matter. A broken or "null" Origin is refused.
  - No Origin and no Sec-Fetch-Site: not sent by a browser page (curl, tests).
    Allowed, as before: no other website can make a browser do that.
*/
export function isOwnSite(headers: Headers): boolean {
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite === "same-origin") return true;

  const origin = headers.get("origin");
  if (!origin) return fetchSite === null || fetchSite === "none";

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false; // "null" or broken
  }
  const hosts = [headers.get("x-forwarded-host")?.split(",")[0], headers.get("host")]
    .map((h) => h?.trim().toLowerCase())
    .filter(Boolean);
  return hosts.includes(originHost);
}
