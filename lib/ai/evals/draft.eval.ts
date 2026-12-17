/*
  LIVE DRAFT EVAL (S5). Costs money: about 1–3 small calls per case per run.
  Needs the dev server running with AI_MODE=live. Like run.eval.ts, it never
  touches the API key: it calls our own /api/gap route, like the browser does.

  Run (Command Prompt):  npm run eval:draft
  Optional: EVAL_RUNS (default 2), EVAL_URL (default http://localhost:3000),
            EVAL_OUT (file for the JSON report).

  "Must" checks (the test fails):
  - every line passes the never-invent guard (no new number, name, level, result; English)
  - no inflation word the user didn't say, nothing from `mustNotHave`
  - the outcome is one the case allows; Similar work is never Shown
  Reported only: which try made the line (first / redraft / translate), how often the edit box opened.
*/
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkDraft } from "../draftGuard";
import type { DraftResult } from "../types";
import { DRAFT_CASES, INFLATION_WORDS, type DraftEvalCase } from "./draftEvalSet";

const RUNS = Number(process.env.EVAL_RUNS ?? 2);
const BASE = process.env.EVAL_URL ?? "http://localhost:3000";

async function draft(c: DraftEvalCase): Promise<DraftResult> {
  const res = await fetch(BASE + "/api/gap", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ step: "draft", requirement: c.requirement, path: c.path, qa: c.qa }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`/api/gap failed: ${data.error}`);
  return data.result as DraftResult;
}

// Whole-word match ("led" must not match "called"); symbols like "%" match anywhere.
function hasWord(text: string, word: string): boolean {
  if (!/^[a-z0-9 -]+$/i.test(word)) return text.includes(word);
  return new RegExp(`\\b${word.replace(/[-]/g, "\\-")}\\b`, "i").test(text);
}

// A result word counts as said when the user said it in Hinglish ("delay kam hua" → "reduced"),
// exactly as CLAUDE.md allows. We ask the guard itself, so both use one word list.
const RESULT_WORDS = new Set(["increased", "reduced", "improved", "saved"]);
function saidInHinglish(word: string, c: DraftEvalCase): boolean {
  if (!RESULT_WORDS.has(word)) return false;
  const problems = checkDraft(word, { answers: c.qa.map((x) => x.answer), confirmedNames: "" });
  return !problems.some((p) => p.kind === "outcome");
}

type Row = { case: string; group: string; run: number; outcome: string; via?: string; status?: string; line?: string; problems: string[] };
const rows: Row[] = [];

describe("draft eval (live)", () => {
  for (const c of DRAFT_CASES) {
    it(`${c.group}: ${c.name}`, { timeout: 120_000 }, async () => {
      const answers = c.qa.map((x) => x.answer).join(" ");
      for (let run = 1; run <= RUNS; run++) {
        const result = await draft(c);
        const problems: string[] = [];

        // Outcome allowed?
        const allowed =
          c.outcome === "declined" ? ["declined"] : c.outcome === "ok_or_edit" ? ["ok", "needs_edit"] : ["ok"];
        if (!allowed.includes(result.outcome)) problems.push(`outcome ${result.outcome}, expected ${allowed.join("/")}`);

        if (result.outcome === "ok") {
          // The same guard the server ran: must be clean.
          const guard = checkDraft(result.line, {
            answers: c.qa.map((x) => x.answer),
            confirmedNames: c.path === "used" ? c.requirement : "",
          });
          problems.push(...guard.map((p) => `guard: ${p.kind} "${p.word}"`));
          for (const w of [...INFLATION_WORDS, ...(c.mustNotHave ?? [])]) {
            if (hasWord(result.line, w) && !hasWord(answers, w) && !saidInHinglish(w, c)) problems.push(`invented "${w}"`);
          }
          // Dev 2026-12-17: the user's own words and numbers stay; no "I" / "my" / "me".
          for (const w of c.mustHave ?? []) if (!hasWord(result.line, w)) problems.push(`dropped "${w}"`);
          for (const n of answers.match(/\d+/g) ?? []) if (!hasWord(result.line, n)) problems.push(`dropped number "${n}"`);
          for (const p of result.line.match(/\b(I|my|me)\b/gi) ?? []) problems.push(`used "${p}"`);
          if (c.path === "similar" && result.status !== "related") problems.push("similar work became Shown");
          if (c.status && result.status !== c.status) problems.push(`status ${result.status}, expected ${c.status}`);
        }

        rows.push({
          case: c.name,
          group: c.group,
          run,
          outcome: result.outcome,
          via: result.outcome === "ok" ? result.via : undefined,
          status: result.outcome === "ok" ? result.status : undefined,
          line: result.outcome === "ok" ? result.line : undefined,
          problems,
        });
        expect(problems, `${c.name}, run ${run}: ${result.outcome === "ok" ? result.line : result.outcome}`).toEqual([]);
      }
    });
  }

  it("report", () => {
    const by = (k: string) => rows.filter((r) => r.outcome === k).length;
    const summary = {
      runs: rows.length,
      ok: by("ok"),
      needsEdit: by("needs_edit"),
      declined: by("declined"),
      via: { first: rows.filter((r) => r.via === "first").length, redraft: rows.filter((r) => r.via === "redraft").length, translate: rows.filter((r) => r.via === "translate").length },
      failed: rows.filter((r) => r.problems.length).length,
    };
    console.info(JSON.stringify(summary, null, 2));
    for (const r of rows) console.info(`${r.problems.length ? "✗" : "✓"} [${r.group}] ${r.case} #${r.run}: ${r.line ?? r.outcome}${r.via ? ` (${r.via})` : ""}`);
    if (process.env.EVAL_OUT) writeFileSync(process.env.EVAL_OUT, JSON.stringify({ summary, rows }, null, 2));
  });
});
