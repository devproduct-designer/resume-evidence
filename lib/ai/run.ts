// SERVER ONLY. Imported by the API routes in app/api/, never by a component,
// so the SDK and the API key never reach the browser.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import * as fixtures from "./fixtures";
import { DraftAnswer, GapQuestionsAnswer, MatchAnswer, RequirementsAnswer, TranslateAnswer, type DraftRequest } from "./schemas";
import {
  DRAFT_SYSTEM,
  MATCH_SYSTEM,
  QUESTIONS_SYSTEM,
  REQUIREMENTS_SYSTEM,
  TRANSLATE_SYSTEM,
  draftMessage,
  matchMessage,
  questionsMessage,
  requirementsMessage,
  translateMessage,
} from "./prompts";
import { isLive } from "./mode"; // mock by default; AI_MODE=live only (also used by the layout)
import { track, trackUsage } from "./track";
import type { ErrorKind, Requirement } from "./types";

export const MODEL = "claude-haiku-5-5";
const MAX_TOKENS = 8000; // room for thinking + the JSON answer
const TRY_TIMEOUT_MS = 25_000; // per try; 2 tries stay under the 60s limit


// Today's date as "2026-12-16" (server clock, UTC), so date ranges become years.
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/*
  Effort per stage (decided from the live comparison, 2026-12-16):
  - requirements: low. Listed every requirement; medium once skipped one.
  - match: medium. Fixed the over-generous and over-strict matches.
  Fixed in code on purpose; AI_EFFORT is no longer read.
  Gap loop (S5), first guess; the draft eval (npm run eval:draft) checks it:
  - questions: low. Short questions, no judging.
  - draft: medium. Must keep meaning and level, also from Hinglish.
  - translate: low. Plain translation, last try only.
*/
const EFFORT = { requirements: "low", match: "medium", questions: "low", draft: "medium", translate: "low" } as const;
type Stage = keyof typeof EFFORT;

// An error the browser understands. Never carries user text.
export class AiError extends Error {
  constructor(public kind: ErrorKind) {
    super(kind);
  }
}

// ---------- Live ----------

let client: Anthropic | null = null;
function getClient(): Anthropic {
  // new Anthropic() reads ANTHROPIC_API_KEY from the server environment by itself.
  // maxRetries 1: the SDK tries once more by itself on busy/overloaded/timeout.
  client ??= new Anthropic({ maxRetries: 1, timeout: TRY_TIMEOUT_MS });
  return client;
}

async function askLive<T extends z.ZodType>(
  stage: Stage,
  system: string,
  message: string,
  shape: T,
  signal: AbortSignal,
): Promise<z.infer<T>> {
  let response;
  try {
    response = await getClient().messages.parse(
      {
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system,
        messages: [{ role: "user", content: message }],
        // effort: per stage (above). format: the answer must fit our shape.
        output_config: { effort: EFFORT[stage], format: zodOutputFormat(shape) },
      },
      { signal },
    );
  } catch (error) {
    throw toAiError(error);
  }

  trackUsage(stage, response.usage, EFFORT[stage]); // numbers only
  // Refused, or cut off before the answer finished → not a usable answer.
  if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
    track(`ai_stop_${response.stop_reason}`);
    throw new AiError("bad_answer");
  }
  if (!response.parsed_output) {
    track("ai_bad_json");
    throw new AiError("bad_answer");
  }
  return response.parsed_output as z.infer<T>;
}

/*
  SDK error → what the user sees. Decided by error type and status code,
  never by reading the error message. Most specific first.
*/
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof Anthropic.APIUserAbortError) return new AiError("timeout"); // user pressed stop / left
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    track("ai_timeout");
    return new AiError("timeout");
  }
  if (error instanceof Anthropic.APIConnectionError) {
    track("ai_connection_error");
    return new AiError("busy");
  }
  if (error instanceof Anthropic.APIError) {
    // Credits finished (402) or the monthly spend limit: users see "busy",
    // Dev sees the "ai_credits_out" count in the logs.
    if (error.status === 402 || error.errorCode === "enforced_spend_limit_reached") {
      track("ai_credits_out");
      return new AiError("busy");
    }
    if (error.status === 401 || error.status === 403) {
      track("ai_auth_error"); // key missing or wrong: Dev must fix. Our fault, so not "too many requests".
      return new AiError("unexpected");
    }
    if (error.status === 429 || error.status === 529 || (error.status ?? 0) >= 500) {
      track("ai_busy");
      return new AiError("busy");
    }
    track("ai_bad_request");
    return new AiError("bad_answer");
  }
  track("ai_unknown_error");
  return new AiError("bad_answer");
}

// ---------- Mock ----------

/*
  Which saved answer to use. Sent by the browser as ?mock=… (tests only;
  ignored in live mode). Stage 2 scenarios start with "match-".
    (none)    good answers        invented  AI invents lines (guard test)
    busy      X1 error            credits   credits finished → X1
    bad_json  broken answer       slow      never answers → "took too long"
    match-busy / match-bad_json / match-slow: same, but in stage 2
  S4 states (fixtures.ts): all-shown (both stages), no-blockers (stage 1),
  match-other-field, match-few-shown, match-two-roles, match-fresher (stage 2).
  S5 (gap loop) scenarios: see "Stage 3" below.
*/
const BOTH_STAGES = new Set(["invented", "all-shown"]);
const MOCK_DELAY_MS = { requirements: 1200, match: 1600 };

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new AiError("timeout"));
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new AiError("timeout"));
    });
  });
}

async function askMock<T>(stage: "requirements" | "match", scenario: string, good: T, saved: Record<string, T>, signal: AbortSignal): Promise<T> {
  // "match-busy" only affects stage 2; "busy" only stage 1; "invented" / "all-shown" both.
  const own = stage === "match" ? scenario.replace(/^match-/, "") : scenario;
  const forThisStage = stage === "match" ? scenario.startsWith("match-") || BOTH_STAGES.has(scenario) : !scenario.startsWith("match-");
  const pick = forThisStage ? own : "";

  if (pick === "slow") await wait(10 * 60_000, signal); // until the browser gives up
  // A short pause so S3 steps look like real work. Tests set AI_MOCK_DELAY=0.
  await wait(process.env.AI_MOCK_DELAY === "0" ? 0 : MOCK_DELAY_MS[stage], signal);
  if (pick === "busy") throw new AiError("busy");
  if (pick === "credits") throw toAiError(new Anthropic.APIError(402, undefined, "mock", new Headers()));
  if (pick === "bad_json") {
    track("ai_bad_json");
    throw new AiError("bad_answer");
  }
  return saved[pick] ?? good;
}

// ---------- The two stages ----------

export function askRequirements(jobPost: string, mock: string, signal: AbortSignal): Promise<RequirementsAnswer> {
  if (!isLive()) {
    // Test scenarios (?mock=…) are made for the sample, so they stay as saved.
    // Plain mock mode: the saved answer quotes the sample job post, so for any
    // other job post use that post's own lines.
    return askMock("requirements", mock, fixtures.REQUIREMENTS_GOOD, fixtures.REQUIREMENTS_SCENARIOS, signal).then((answer) =>
      mock ? answer : fixtures.mockRequirementsFor(jobPost, answer),
    );
  }
  return askLive("requirements", REQUIREMENTS_SYSTEM, requirementsMessage(jobPost), RequirementsAnswer, signal);
}

export function askMatches(resume: string, requirements: Requirement[], mock: string, signal: AbortSignal): Promise<MatchAnswer> {
  if (!isLive()) {
    // Plain mock mode with requirements that aren't the sample's: no saved
    // match fits them, so every card asks the person (Needs your input).
    return askMock("match", mock, fixtures.MATCH_GOOD, fixtures.MATCH_SCENARIOS, signal).then((answer) =>
      mock ? answer : fixtures.mockMatchesFor(requirements, answer),
    );
  }
  return askLive("match", MATCH_SYSTEM, matchMessage(resume, requirements, today()), MatchAnswer, signal);
}

// ---------- Stage 3: the gap loop (S5) ----------

/*
  Mock scenarios for S5 (?mock=… in the address, mock mode only):
    gap-busy / gap-slow / gap-bad_json      the questions call fails → fixed questions
    draft-busy / draft-slow / draft-bad_json the draft call fails → "Couldn't draft that"
    draft-inflated  the first draft adds "Led" and a number → the guard asks again
    draft-empty     the AI writes an empty line (found nothing usable) → "Tell me a bit more"
  The mock drafter can't translate: it repeats the user's answer, cleaned up.
  So an English answer passes, and a Hinglish one fails every try → edit box.
*/
const GAP_MOCK_DELAY_MS = { questions: 500, draft: 900, translate: 500 };

async function mockTrouble(stage: "questions" | "draft" | "translate", mock: string, signal: AbortSignal) {
  const prefix = stage === "questions" ? "gap-" : "draft-";
  const pick = mock.startsWith(prefix) ? mock.slice(prefix.length) : "";
  if (pick === "slow") await wait(10 * 60_000, signal);
  await wait(process.env.AI_MOCK_DELAY === "0" ? 0 : GAP_MOCK_DELAY_MS[stage], signal);
  if (pick === "busy") throw new AiError("busy");
  if (pick === "bad_json") {
    track("ai_bad_json");
    throw new AiError("bad_answer");
  }
}

export async function askGapQuestions(requirement: string, jobPostLine: string, mock: string, signal: AbortSignal): Promise<GapQuestionsAnswer> {
  if (isLive()) {
    return askLive("questions", QUESTIONS_SYSTEM, questionsMessage(requirement, jobPostLine), GapQuestionsAnswer, signal);
  }
  await mockTrouble("questions", mock, signal);
  return fixtures.mockQuestions(requirement);
}

export async function askDraft(
  req: DraftRequest,
  retry: { previous: string; problems: string[] } | undefined,
  mock: string,
  signal: AbortSignal,
): Promise<DraftAnswer> {
  if (isLive()) return askLive("draft", DRAFT_SYSTEM, draftMessage(req.path, req.qa, retry), DraftAnswer, signal);
  await mockTrouble("draft", mock, signal);
  if (mock === "draft-empty") return { line: "", left_out: [], kind: "same" };
  return fixtures.mockDraft(req, { inflate: mock === "draft-inflated" && !retry });
}

export async function askTranslate(answers: string[], mock: string, signal: AbortSignal): Promise<TranslateAnswer> {
  if (isLive()) return askLive("translate", TRANSLATE_SYSTEM, translateMessage(answers), TranslateAnswer, signal);
  await mockTrouble("translate", mock, signal);
  return { line: fixtures.echoAnswer(answers) };
}
