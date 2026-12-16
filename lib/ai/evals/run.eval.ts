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
import type { Blocker, Card, Requirement } from "../types";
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

type RunReport = {
  case: string;
  run: number;
  requirementsFound: number;
  counts: ReturnType<typeof countStatuses>;
  missing: string[]; // expected requirement lines no requirement quotes
  extra: string[]; // requirements that match no expected line
  uncoveredByCode: number; // what the in-app coverage check would log
  blockers: Blocker[];
  wrong: { line: string; got: string; accepted: string; why?: string }[];
  mustHaveWrong: { line: string; got: boolean }[];
};

async function runOnce(c: EvalCase, run: number): Promise<RunReport> {
  // Same as the app: stage 1 job post only; stage 2 resume with contacts hidden.
  const { requirements, blockers } = await post<{ requirements: Requirement[]; blockers: Blocker[] }>(
    "/api/requirements",
    { jobPost: c.jobPost },
  );
  const { cards } = await post<{ cards: Card[] }>("/api/match", {
    resume: hideContactDetails(EVAL_RESUME),
    requirements,
  });

  const report: RunReport = {
    case: c.name,
    run,
    requirementsFound: requirements.length,
    counts: countStatuses(cards),
    missing: [],
    extra: cards.filter((card) => !c.expected.some((e) => coversLine(card.jobPostLine, e.line))).map((card) => card.jobPostLine),
    uncoveredByCode: uncoveredRequirementLines(c.jobPost, [...requirements, ...blockers].map((r) => r.jobPostLine)).length,
    blockers,
    wrong: [],
    mustHaveWrong: [],
  };

  for (const e of c.expected) {
    const matching = cards.filter((card) => coversLine(card.jobPostLine, e.line));
    if (matching.length === 0) {
      report.missing.push(e.line);
      continue;
    }
    for (const card of matching) {
      if (!e.statuses.includes(card.status)) {
        report.wrong.push({
          line: e.line,
          got: card.status + (card.resumeLine ? ` · "${card.resumeLine}"` : ""),
          accepted: e.statuses.join(" / "),
          why: e.why,
        });
      }
      if (card.mustHave !== e.mustHave) report.mustHaveWrong.push({ line: e.line, got: card.mustHave });
    }
  }
  return report;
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
    for (const r of reports) {
      const { shown, needsInput, notShown, total } = r.counts;
      process.stdout.write(
        `EVAL ${r.case} #${r.run}: ${r.requirementsFound} found · ${shown} shown / ${needsInput} needs input / ${notShown} not shown (total ${total}) · missing ${r.missing.length} · wrong ${r.wrong.length} · must-have wrong ${r.mustHaveWrong.length}\n`,
      );
    }
    expect(reports.length).toBe(EVAL_CASES.length * RUNS);
  },
  15 * 60_000,
);
