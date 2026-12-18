// SERVER ONLY (uses run.ts). The draft step of the gap loop, with the guard.
import { needsMore } from "./answerCheck";
import { checkDraft, stem, wordsOf, type DraftProblem, type DraftSources } from "./draftGuard";
import { askDraft, askTranslate } from "./run";
import type { DraftRequest } from "./schemas";
import { track } from "./track";
import type { DraftResult } from "./types";

/*
  Dev's rule: the resume line is ALWAYS English and ALWAYS passes the guard.
  1. Draft → guard.
  2. Fails → draft once more, telling the AI exactly what broke.
  3. Fails again → one "translate only" try: plain English of the answer. Guard again.
  4. Still fails → "needs_edit": the browser opens the edit box and asks for
     the user's own English. The user's raw Hinglish never goes into the resume.
  Before all this: too little in the answer, or an empty first draft → "need_more"
  ("Tell me a bit more…", answer kept). Nothing is drafted from "Hey".

  Each AI call can take a while, so if the first two already took too long,
  we skip to step 4 instead of running past the 60-second limit.
*/
const TIME_BUDGET_MS = 35_000;

// Problems in words the AI understands (for the second try).
function describe(p: DraftProblem): string {
  switch (p.kind) {
    case "number":
      return `"${p.word}" is a number the user never said. Remove it.`;
    case "name":
      return `"${p.word}" is a tool or name the user never said. Remove it.`;
    case "level":
      return `"${p.word}" raises their level, and the user never said it. Use their own level.`;
    case "outcome":
      return `"${p.word}" is a result the user never said. Remove it.`;
    case "dropped_number":
      return `The user said "${p.word}". Keep this number in the line.`;
    case "pronoun":
      return `Remove "${p.word}". A resume line never uses "I", "my" or "me".`;
    case "not_english":
      return "The line is not in English. Write it in English.";
    case "empty":
      return "The line is empty.";
    case "too_long":
      return "The line is too long. Keep it under 25 words.";
  }
}

// One count per problem kind (anonymous: kinds only, never the words).
function trackProblems(step: string, problems: DraftProblem[]) {
  track(`draft_${step}_failed`);
  for (const kind of new Set(problems.map((p) => p.kind))) track(`draft_problem_${kind}`);
}

// "left out" notes must use the user's own words too (they show under the draft).
function keepLeftOut(items: string[], answers: string[]): string[] {
  const mine = new Set(answers.flatMap(wordsOf).map(stem));
  return items
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s && s.length <= 80 && wordsOf(s).every((w) => w.length <= 3 || mine.has(stem(w))))
    .slice(0, 3);
}

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

// live: real AI or the mock drafter, decided by the route for this check.
export async function draftLine(req: DraftRequest, mock: string, signal: AbortSignal, live: boolean): Promise<DraftResult> {
  const started = Date.now();
  const answers = req.qa.map((x) => x.answer.trim()).filter(Boolean);
  // "I've used it": the user confirmed the requirement itself, so its name words count.
  const sources: DraftSources = { answers, confirmedNames: req.path === "used" ? req.requirement : "" };

  // 0. Too little to write from ("Hey", "ok", "abc"): no AI call, ask for more.
  //    The browser checks this too; this covers old pages and direct calls.
  if (needsMore(req.path, answers)) {
    track("draft_need_more");
    return { outcome: "need_more" };
  }

  // 1. First draft
  const first = await askDraft(req, undefined, mock, signal, live);
  if (req.path === "other" && first.kind === "none") {
    track("draft_declined");
    return { outcome: "declined" };
  }
  // The AI found nothing usable and wrote an empty line: ask for more (no retries).
  if (!oneLine(first.line)) {
    track("draft_need_more");
    return { outcome: "need_more" };
  }
  // Similar work → Related work added. "Type something else" that shows only similar work → related too.
  const status = req.path === "similar" || (req.path === "other" && first.kind === "similar") ? "related" : "shown";

  let line = oneLine(first.line);
  let problems = checkDraft(line, sources);
  if (problems.length === 0) {
    track("draft_ok");
    return { outcome: "ok", line, leftOut: keepLeftOut(first.left_out, answers), status, via: "first" };
  }
  trackProblems("first", problems);

  // 2. Once more, with the problems
  const second = await askDraft(req, { previous: line, problems: problems.map(describe) }, mock, signal, live);
  line = oneLine(second.line);
  problems = checkDraft(line, sources);
  if (problems.length === 0) {
    track("draft_redraft_ok");
    return { outcome: "ok", line, leftOut: keepLeftOut(second.left_out, answers), status, via: "redraft" };
  }
  trackProblems("redraft", problems);

  // 3. Translate only (skipped if we are already close to the time limit)
  if (Date.now() - started < TIME_BUDGET_MS) {
    const third = await askTranslate(answers, mock, signal, live);
    line = oneLine(third.line);
    problems = checkDraft(line, sources);
    if (problems.length === 0) {
      track("draft_translate_ok");
      return { outcome: "ok", line, leftOut: [], status, via: "translate" };
    }
    trackProblems("translate", problems);
  }

  // 4. The user writes it
  track("draft_needs_edit");
  return { outcome: "needs_edit" };
}
