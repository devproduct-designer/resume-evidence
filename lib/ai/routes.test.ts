import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as matchPOST } from "../../app/api/match/route";
import { POST as requirementsPOST } from "../../app/api/requirements/route";
import { POST as eventPOST } from "../../app/api/event/route";
import { SAMPLE_JOB_POST, SAMPLE_RESUME } from "../../components/s1Copy";
import { hideContactDetails } from "../../components/s2s3Copy";
import { countStatuses } from "./counts";
import type { Blocker, Card, Requirement } from "./types";

// These tests use the saved answers only. They must never reach the real API.
beforeEach(() => {
  vi.stubEnv("AI_MODE", "mock");
  vi.stubEnv("AI_MOCK_DELAY", "0");
  vi.stubEnv("ANTHROPIC_API_KEY", ""); // even a real key in the environment is hidden here
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("No network in tests"));
  vi.spyOn(console, "info").mockImplementation(() => {}); // quiet anonymous counts
});

function call(handler: (r: Request) => Promise<Response>, body: object, headers: Record<string, string> = {}) {
  return handler(
    new Request("http://localhost:3000/api/x", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000", ...headers },
      body: JSON.stringify(body),
    }),
  );
}

async function getRequirements(mock?: string): Promise<Requirement[]> {
  const res = await call(requirementsPOST, { jobPost: SAMPLE_JOB_POST, mock });
  return (await res.json()).requirements;
}

describe("mock flow, both stages", () => {
  it("sample job post → 12 requirements, must-haves only where the job post says so", async () => {
    const reqs = await getRequirements();
    expect(reqs).toHaveLength(12);
    expect(reqs.filter((r) => r.mustHave).map((r) => r.id)).toEqual(["r1", "r2"]);
  });

  it("sample job post: no skipped lines, so no re-ask", async () => {
    await getRequirements();
    const logged = vi.mocked(console.info).mock.calls.map((c) => String(c[0]));
    expect(logged).toContain(JSON.stringify({ event: "requirement_lines_uncovered", n: 0 }));
    expect(logged.some((l) => l.includes("still_uncovered"))).toBe(false);
  });

  it("sample resume (contacts hidden) → cards whose counts add up", async () => {
    const requirements = await getRequirements();
    const res = await call(matchPOST, { resume: hideContactDetails(SAMPLE_RESUME), requirements });
    const { cards } = (await res.json()) as { cards: Card[] };
    expect(countStatuses(cards)).toEqual({ shown: 5, related: 0, needsInput: 3, notShown: 4, total: 12 });
    // Every Shown card quotes the resume word for word.
    for (const card of cards.filter((c) => c.status === "shown")) {
      expect(SAMPLE_RESUME).toContain(card.resumeLine);
    }
  });

  it("invented answers: guard drops / fixes them", async () => {
    const reqs = await getRequirements("invented");
    expect(reqs).toHaveLength(12); // "5+ years" dropped
    expect(reqs.find((r) => r.requirement === "Tableau dashboards")?.mustHave).toBe(false); // guess fixed
    const res = await call(matchPOST, { resume: SAMPLE_RESUME, requirements: reqs, mock: "invented" });
    const { cards } = (await res.json()) as { cards: Card[] };
    expect(cards.find((c) => c.id === "r4")?.status).toBe("not_shown"); // invented line
    expect(cards.find((c) => c.id === "r12")?.status).toBe("not_shown"); // missing answer
  });
});

describe("S4 test states (mock only)", () => {
  async function run(mock: string) {
    const reqRes = await (await call(requirementsPOST, { jobPost: SAMPLE_JOB_POST, mock })).json();
    const match = await (await call(matchPOST, { resume: SAMPLE_RESUME, requirements: reqRes.requirements, mock })).json();
    return { blockers: reqRes.blockers, cards: match.cards as Card[], fit: match.fit };
  }

  it("all-shown: every card Shown, no blocker", async () => {
    const { cards, blockers } = await run("all-shown");
    expect(countStatuses(cards)).toEqual({ shown: 6, related: 0, needsInput: 0, notShown: 0, total: 6 });
    expect(blockers).toEqual([]);
  });

  it("no-blockers: normal cards, no location flag", async () => {
    const { cards, blockers } = await run("no-blockers");
    expect(cards).toHaveLength(12);
    expect(blockers).toEqual([]);
  });

  it("match-other-field: field note on, core work of the job's field Not shown", async () => {
    const { cards, fit } = await run("match-other-field");
    expect(fit.showFieldNote).toBe(true);
    expect(cards.find((c) => c.id === "r5")?.status).toBe("not_shown");
  });

  it("match-few-shown: 2 of 12 shown (JPG 4c)", async () => {
    const { cards } = await run("match-few-shown");
    expect(countStatuses(cards).shown).toBe(2);
    expect(cards).toHaveLength(12);
  });

  it("the location blocker shows its own words, not the job title", async () => {
    const { blockers } = await run(""); // the normal sample answer
    expect((blockers as Blocker[]).map((b) => [b.kind, b.detail])).toEqual([["location", "On-site, Berlin"]]);
  });
});

describe("errors keep a clear kind", () => {
  it.each([
    ["busy", 503, "busy"],
    ["credits", 503, "busy"],
    ["bad_json", 502, "bad_answer"],
  ])("mock=%s → %i %s", async (mock, status, kind) => {
    const res = await call(requirementsPOST, { jobPost: SAMPLE_JOB_POST, mock });
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ ok: false, error: kind });
  });

  it("match-busy only fails stage 2", async () => {
    const requirements = await getRequirements("match-busy");
    expect(requirements).toHaveLength(12);
    const res = await call(matchPOST, { resume: SAMPLE_RESUME, requirements, mock: "match-busy" });
    expect(await res.json()).toEqual({ ok: false, error: "busy" });
  });

  it("refuses other sites, huge job posts and wrong shapes", async () => {
    const other = await call(requirementsPOST, { jobPost: SAMPLE_JOB_POST }, { origin: "https://evil.example" });
    expect(other.status).toBe(400);
    const long = await call(requirementsPOST, { jobPost: SAMPLE_JOB_POST + " ".repeat(35_000) });
    expect(long.status).toBe(200); // under 40,000 characters: fine
    const huge = await call(requirementsPOST, { jobPost: "x".repeat(40_001) });
    expect(huge.status).toBe(413);
    expect(await huge.json()).toEqual({ ok: false, error: "too_large" });
    const wrong = await call(matchPOST, { resume: "hi", requirements: [] });
    expect(wrong.status).toBe(400);
  });

  it("event route: only wrong_match, no text, logs just the count", async () => {
    const ok = await call(eventPOST, { event: "wrong_match" });
    expect(await ok.json()).toEqual({ ok: true });
    const logged = vi.mocked(console.info).mock.calls.map((c) => String(c[0]));
    expect(logged).toContain(JSON.stringify({ event: "wrong_match", n: 1 }));
    // Unknown names, extra fields (like card text) and other sites are refused.
    expect((await call(eventPOST, { event: "anything" })).status).toBe(400);
    expect((await call(eventPOST, { event: "wrong_match", text: "Tableau" })).status).toBe(400);
    expect((await call(eventPOST, { event: "wrong_match" }, { origin: "https://evil.example" })).status).toBe(400);
  });

  it("stop: an aborted request ends without an answer", async () => {
    const controller = new AbortController();
    const pending = requirementsPOST(
      new Request("http://localhost:3000/api/requirements", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobPost: SAMPLE_JOB_POST, mock: "slow" }),
        signal: controller.signal,
      }),
    );
    setTimeout(() => controller.abort(), 50);
    const res = await pending;
    expect((await res.json()).ok).toBe(false);
  });
});
