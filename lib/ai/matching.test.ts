import { beforeEach, describe, expect, it, vi } from "vitest";
import { countStatuses } from "./counts";
import { uncoveredRequirementLines } from "./guard";
import { LONG_JOB_POST, LONG_RESUME } from "./evals/longPair";
import type { MatchAnswer } from "./schemas";
import type { Requirement } from "./types";

// The pretend AI: every group's answer is made here, nothing is sent anywhere.
vi.mock("./run", async (original) => ({ ...(await original<typeof import("./run")>()), askMatches: vi.fn() }));
import { AiError, askMatches } from "./run";
import { BATCH_SIZE, matchAll, mergeProfile, splitRequirements } from "./matching";

const profile: MatchAnswer["profile"] = {
  current_role: "Product Designer",
  profile_clear: true,
  resume_field: "design",
  job_field: "design",
  fields_match: true,
};
const REAL_LINE = "Ran card sorting with 18 customers to reorganise the help section";
const requirements: Requirement[] = LONG_JOB_POST.split("\n")
  .filter((l) => l.startsWith("- "))
  .map((l, i) => ({ id: `r${i + 1}`, requirement: l.slice(2), jobPostLine: l.slice(2), mustHave: false }));

function answer(batch: Requirement[], over: Partial<MatchAnswer> = {}): MatchAnswer {
  return {
    profile,
    roles: [],
    projects: [],
    matches: batch.map((r) => ({ requirement_id: r.id, status: "shown", resume_line: REAL_LINE, gap_category: "other", hint_line: "" })),
    ...over,
  };
}
const signal = () => new AbortController().signal;

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.mocked(askMatches).mockReset();
  vi.mocked(askMatches).mockImplementation(async (_resume, batch) => answer(batch));
});

describe("splitRequirements", () => {
  it("even groups of at most 5, nothing lost, same order", () => {
    for (const n of [1, 5, 6, 12, 24, 40]) {
      const list = Array.from({ length: n }, (_, i) => ({ ...requirements[0], id: `r${i + 1}` }));
      const batches = splitRequirements(list);
      expect(batches.flat()).toEqual(list);
      expect(Math.max(...batches.map((b) => b.length))).toBeLessThanOrEqual(BATCH_SIZE);
      expect(Math.max(...batches.map((b) => b.length)) - Math.min(...batches.map((b) => b.length))).toBeLessThanOrEqual(1);
    }
  });
});

describe("matchAll", () => {
  it("live: groups run at the same time; every requirement gets exactly one card, in order", async () => {
    let running = 0;
    let most = 0;
    vi.mocked(askMatches).mockImplementation(async (_resume, batch) => {
      most = Math.max(most, ++running);
      await new Promise((r) => setTimeout(r, 5));
      running--;
      return answer(batch);
    });
    const { result } = await matchAll(LONG_RESUME, requirements, "", signal(), true);
    expect(most).toBe(Math.ceil(requirements.length / BATCH_SIZE));
    expect(result.cards.map((c) => c.id)).toEqual(requirements.map((r) => r.id));
    expect(countStatuses(result.cards).total).toBe(requirements.length);
    // Coverage across the merged result: no requirement line of the job post is missing.
    expect(uncoveredRequirementLines(LONG_JOB_POST, result.cards.map((c) => c.jobPostLine)).filter((l) => requirements.some((r) => l.includes(r.jobPostLine)))).toEqual([]);
    // Every group gets exactly the resume text that was sent.
    expect(vi.mocked(askMatches).mock.calls.every((c) => c[0] === LONG_RESUME)).toBe(true);
  });

  it("demo: one call, not split", async () => {
    await matchAll(LONG_RESUME, requirements, "", signal(), false);
    expect(askMatches).toHaveBeenCalledTimes(1);
  });

  it("the guard still checks every group: an invented line is never Shown, a skipped one is counted", async () => {
    vi.mocked(askMatches).mockImplementation(async (_resume, batch) => {
      const a = answer(batch);
      a.matches[0].resume_line = "Led a team of 40 designers";
      a.matches.pop();
      return a;
    });
    const { result, rejections } = await matchAll(LONG_RESUME, requirements, "", signal(), true);
    const groups = Math.ceil(requirements.length / BATCH_SIZE);
    expect(rejections).toMatchObject({ resume_line_rejected: groups, match_missing: groups });
    expect(result.cards.filter((c) => c.status === "shown").every((c) => c.resumeLine === REAL_LINE)).toBe(true);
  });

  it("one group fails → the whole check fails and the others are cancelled", async () => {
    const cancelled: boolean[] = [];
    vi.mocked(askMatches).mockImplementation((_resume, batch, _mock, s) => {
      if (batch[0].id === "r1") return Promise.reject(new AiError("timeout"));
      return new Promise((_, reject) => s.addEventListener("abort", () => { cancelled.push(true); reject(new AiError("timeout")); }));
    });
    await expect(matchAll(LONG_RESUME, requirements, "", signal(), true)).rejects.toMatchObject({ kind: "timeout" });
    expect(cancelled).toHaveLength(Math.ceil(requirements.length / BATCH_SIZE) - 1);
  });
});

describe("mergeProfile: one answer for the whole check", () => {
  it("most groups decide", () => {
    const off = { ...profile, fields_match: false };
    expect(mergeProfile([off, off, profile]).fields_match).toBe(false);
    expect(mergeProfile([off, profile, profile]).fields_match).toBe(true);
  });
  it("a tie takes the careful side (Needs your input, not Not shown)", () => {
    expect(mergeProfile([profile, { ...profile, fields_match: false }]).fields_match).toBe(true);
    expect(mergeProfile([profile, { ...profile, profile_clear: false }]).profile_clear).toBe(false);
  });
});
