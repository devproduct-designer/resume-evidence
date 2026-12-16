/*
  LIVE EVAL. Costs money: about $0.002 per check.
  Needs the dev server running with AI_MODE=live. This file never touches the
  API key: it calls our own routes on the dev server, like the browser does.

  Run (Command Prompt):  npm run eval
  Optional: EVAL_RUNS (default 3), EVAL_URL (default http://localhost:3000),
            EVAL_OUT (file for the JSON report).
  Not part of `npm test` (only *.test.ts files run there).
*/
import { writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { hideContactDetails } from "../../../components/s2s3Copy";
import { countStatuses } from "../counts";
import { coversLine, uncoveredRequirementLines } from "../guard";
import type { Blocker, Card, Fit, Requirement } from "../types";
import { EVAL_CASES, EVAL_RESUME, type EvalCase } from "./evalSet";

const RUNS = Number(process.env.EVAL_RUNS ?? 3);
const BASE = process.env.EVAL_URL ?? "http://localhost:3000";

async function post<T>(path: string, body: object): Promise<T> {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`${path} failed: ${data.error}`);
  return data as T;
}

// One requirement line in one run: what the check said.
type LineResult = {
  line: string; // expected job-post line
  status: string; // "missing" if no requirement quoted it
  resumeLine: string | null; // Shown: the quoted line
  suggestion: string | null; // AI "related" line (data only, never shown in v1)
  category: string | null; // the AI's gap category (null for Shown / missing)
  hintLine: string | null; // checked hint line (data only)
  ok: boolean; // status (and category, if the eval set gives one) is accepted
};

type RunReport = {
  case: string;
  run: number;
  requirementsFound: number;
  counts: ReturnType<typeof countStatuses>;
  fit: Fit;
  fitOk: boolean;
  lines: LineResult[];
  extra: string[]; // requirements that match no expected line
  uncoveredByCode: number; // what the in-app coverage check would log
  blockers: Blocker[];
  mustHaveWrong: string[];
};

async function runOnce(c: EvalCase, run: number): Promise<RunReport> {
  // Same as the app: stage 1 job post only; stage 2 resume with contacts hidden.
  const { requirements, blockers } = await post<{ requirements: Requirement[]; blockers: Blocker[] }>(
    "/api/requirements",
    { jobPost: c.jobPost },
  );
  const { cards, fit } = await post<{ cards: Card[]; fit: Fit }>("/api/match", {
    resume: hideContactDetails(EVAL_RESUME),
    requirements,
  });

  const lines: LineResult[] = [];
  const mustHaveWrong: string[] = [];
  for (const e of c.expected) {
    const card = cards.find((k) => coversLine(k.jobPostLine, e.line));
    if (!card) {
      lines.push({ line: e.line, status: "missing", resumeLine: null, suggestion: null, category: null, hintLine: null, ok: false });
      continue;
    }
    const categoryOk = !card.gapCategory || !e.categories || e.categories.includes(card.gapCategory);
    lines.push({
      line: e.line,
      status: card.status,
      resumeLine: card.resumeLine,
      suggestion: card.suggestion,
      category: card.gapCategory,
      hintLine: card.hintLine,
      ok: e.statuses.includes(card.status) && categoryOk,
    });
    if (card.mustHave !== e.mustHave) mustHaveWrong.push(e.line);
  }

  return {
    case: c.name,
    run,
    requirementsFound: requirements.length,
    counts: countStatuses(cards),
    fit,
    fitOk: fit.fieldsMatch === c.fieldsMatch,
    lines,
    extra: cards.filter((k) => !c.expected.some((e) => coversLine(k.jobPostLine, e.line))).map((k) => k.jobPostLine),
    uncoveredByCode: uncoveredRequirementLines(c.jobPost, [...requirements, ...blockers].map((r) => r.jobPostLine)).length,
    blockers,
    mustHaveWrong,
  };
}

it(
  "live eval",
  async () => {
    const reports: RunReport[] = [];
    for (const c of EVAL_CASES) {
      for (let run = 1; run <= RUNS; run++) reports.push(await runOnce(c, run));
    }
    if (process.env.EVAL_OUT) writeFileSync(process.env.EVAL_OUT, JSON.stringify(reports, null, 2));

    // Short summary in the test output.
    const out = (s: string) => process.stdout.write(s + "\n");
    for (const c of EVAL_CASES) {
      const runs = reports.filter((r) => r.case === c.name);
      for (const r of runs) {
        const { shown, needsInput, notShown, total } = r.counts;
        out(
          `EVAL ${r.case} #${r.run}: ${r.requirementsFound} found · ${shown}/${needsInput}/${notShown} (total ${total}) · ` +
            `fields_match ${r.fit.fieldsMatch} (${r.fit.resumeField} vs ${r.fit.jobField}) ${r.fitOk ? "ok" : "WRONG"} · ` +
            `note ${r.fit.showFieldNote} · wrong ${r.lines.filter((l) => !l.ok).length} · must-have wrong ${r.mustHaveWrong.length}`,
        );
      }
      // Every line, every run: status (category). Flips are marked.
      c.expected.forEach((e, i) => {
        const statuses = runs.map((r) => r.lines[i].status);
        const categories = runs.map((r) => r.lines[i].category ?? "-");
        const flip = new Set(statuses).size > 1 ? "FLIP-STATUS " : new Set(categories).size > 1 ? "FLIP-CATEGORY " : "";
        const okMarks = runs.map((r) => (r.lines[i].ok ? "" : "✗")).join("");
        out(`LINE ${flip}${c.name} · ${e.line.slice(0, 60)} · ${runs.map((r) => `${r.lines[i].status} (${r.lines[i].category ?? "-"})`).join(" / ")} ${okMarks}`);
      });
    }
    expect(reports.length).toBe(EVAL_CASES.length * RUNS);
  },
  15 * 60_000,
);
