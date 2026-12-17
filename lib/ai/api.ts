// BROWSER side: how components call our two API routes.
// No key, no SDK here — just fetch to our own server.
import type { Blocker, Card, ErrorKind, Requirement } from "./types";

export class CheckError extends Error {
  constructor(public kind: ErrorKind) {
    super(kind);
  }
}

async function post<T>(url: string, body: object, signal: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal, // stop icon → abort → the request (and the AI call) is cancelled
    });
  } catch (error) {
    if (signal.aborted) throw error; // stopped on purpose: the caller ignores it
    throw new CheckError("busy"); // offline / network problem
  }
  const data = await response.json().catch(() => null);
  if (data?.ok) return data as T;
  throw new CheckError(data?.error ?? "busy");
}

// `mock` picks a saved answer for testing (from ?mock=… in the address).
export function fetchRequirements(jobPost: string, mock: string, signal: AbortSignal) {
  return post<{ requirements: Requirement[]; blockers: Blocker[] }>(
    "/api/requirements",
    { jobPost, mock: mock || undefined },
    signal,
  );
}

export function fetchMatches(resume: string, requirements: Requirement[], mock: string, signal: AbortSignal) {
  return post<{ cards: Card[] }>("/api/match", { resume, requirements, mock: mock || undefined }, signal);
}
