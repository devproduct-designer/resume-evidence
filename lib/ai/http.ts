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
  // Same check Next.js uses for Server Actions: Origin must match the host
  // (X-Forwarded-Host behind a proxy like Vercel, otherwise Host).
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) throw new AiError("bad_request");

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
