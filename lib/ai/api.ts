// BROWSER side: how components call our two API routes.
// No key, no SDK here — just fetch to our own server.
import { ERROR_KINDS, type Blocker, type DraftResult, type ErrorKind, type GapPath, type GapQuestions, type MatchResult, type Requirement } from "./types";
import { crashName } from "@/lib/crashNames";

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
    throw new CheckError("unexpected"); // offline / network problem: NOT "too many requests"
  }
  const data = await response.json().catch(() => null);
  if (data?.ok) return data as T;
  // Only a kind our own server sends counts. Anything else (an HTML error page,
  // a crash, a login page in front of the site) is "unexpected", never "busy".
  throw new CheckError(ERROR_KINDS.includes(data?.error) ? data.error : "unexpected");
}

// `mock` picks a saved answer for testing (from ?mock=… in the address).
// Starts a check. resumeIsSample: only yes/no is sent, never the resume (privacy).
// The answer has the check ID (needed by stage 2 and the gap chat) and whether it's a demo check.
export function fetchRequirements(jobPost: string, resumeIsSample: boolean, mock: string, signal: AbortSignal) {
  return post<{ requirements: Requirement[]; blockers: Blocker[]; checkId: string; demo: boolean }>(
    "/api/requirements",
    { jobPost, resumeIsSample, mock: mock || undefined },
    signal,
  );
}

export function fetchMatches(resume: string, requirements: Requirement[], checkId: string, mock: string, signal: AbortSignal) {
  return post<MatchResult>("/api/match", { resume, requirements, checkId, mock: mock || undefined }, signal);
}

// S5: the questions for one gap.
export function fetchGapQuestions(requirement: string, jobPostLine: string, checkId: string, mock: string, signal: AbortSignal) {
  return post<{ questions: GapQuestions }>(
    "/api/gap",
    { step: "questions", requirement, jobPostLine, checkId, mock: mock || undefined },
    signal,
  );
}

// S5: one resume line from the user's answers (checked on the server).
export function fetchDraft(
  requirement: string,
  path: GapPath,
  qa: { question: string; answer: string }[],
  checkId: string,
  mock: string,
  signal: AbortSignal,
) {
  return post<{ result: DraftResult }>("/api/gap", { step: "draft", requirement, path, qa, checkId, mock: mock || undefined }, signal);
}

/*
  Anonymous count from the browser. Sends the event NAME and the check ID
  (so the server can tell the sample apart), never card text. Demo checks ("d_…")
  send only downloads (counted as sample_downloads). Fire and forget: if it fails, nothing changes for the
  person. keepalive lets it finish even if the tab closes.
*/
export function sendEvent(event: "wrong_match" | "gap_filled_first" | "downloads", checkId: string) {
  if (!checkId.startsWith("l_") && !(event === "downloads" && checkId.startsWith("d_"))) return;
  fetch("/api/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, checkId }),
    keepalive: true,
  }).catch(() => {});
}

// The page crashed (FlowBoundary): the error's name only, one line in the server log. Nothing is saved.
export function sendCrash(error: unknown) {
  fetch("/api/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event: "client_crash", name: crashName(error) }),
    keepalive: true,
  }).catch(() => {});
}

// S8 feedback. The check ID only tells the server "sample" or "own"; it isn't saved.
export function sendFeedback(feedback: { rating: number; comment: string; email: string }, checkId: string, signal: AbortSignal) {
  return post<{ ok: true }>("/api/feedback", { ...feedback, checkId: checkId || undefined }, signal);
}
