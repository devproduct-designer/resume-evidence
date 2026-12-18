import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as matchPOST } from "../../app/api/match/route";
import { POST as requirementsPOST } from "../../app/api/requirements/route";
import { POST as eventPOST } from "../../app/api/event/route";
import { POST as gapPOST } from "../../app/api/gap/route";
import { SAMPLE_JOB_POST, SAMPLE_RESUME } from "../../components/s1Copy";
import { hideContactDetails } from "../../components/s2s3Copy";
import { countStatuses } from "./counts";
import { FRESHER_RESUME } from "./fixtures";
import { memoryStore, setStoreForTests } from "./store";
import type { Blocker, Card, Requirement } from "./types";

// These tests use the saved answers only. They must never reach the real API.
beforeEach(() => {
  vi.stubEnv("AI_MODE", "mock");
  vi.stubEnv("AI_MOCK_DELAY", "0");
  vi.stubEnv("ANTHROPIC_API_KEY", ""); // even a real key in the environment is hidden here
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("No network in tests"));
  vi.spyOn(console, "info").mockImplementation(() => {}); // quiet anonymous counts
  setStoreForTests(memoryStore()); // a fresh pretend Redis for every test
});
afterEach(() => setStoreForTests(undefined));

// One pretend browser (its random-ID cookie). Limits have their own tests (limits.test.ts).
const DEVICE_COOKIE = "rev_did=11111111-1111-4111-8111-111111111111";

// Start a demo check with the sample, as the browser does, and return its ID.
async function newCheckId(mock?: string): Promise<string> {
  const res = await requirementsPOST(
    new Request("http://localhost:3000/api/requirements", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", cookie: DEVICE_COOKIE },
      body: JSON.stringify({ jobPost: SAMPLE_JOB_POST, resumeIsSample: true, mock }),
    }),
  );
  return (await res.json()).checkId;
}

/*
  Calls a route the way the browser does:
  - stage 1 says "the resume is the sample" (unless the test says otherwise)
  - stage 2 and the gap chat get a check ID from a fresh stage 1, unless the test gives one
*/
async function call(handler: (r: Request) => Promise<Response>, body: Record<string, unknown>, headers: Record<string, string> = {}) {
  const full = { ...body };
  if (handler === requirementsPOST && !("resumeIsSample" in full)) full.resumeIsSample = true;
  if ((handler === matchPOST || handler === gapPOST) && !("checkId" in full)) full.checkId = await newCheckId();
  return handler(
    new Request("http://localhost:3000/api/x", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000", cookie: DEVICE_COOKIE, ...headers },
      body: JSON.stringify(full),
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

  it("event route: known names only, no text, logs just the count (live checks only)", async () => {
    const ok = await call(eventPOST, { event: "wrong_match", checkId: "l_11111111-1111-4111-8111-111111111111" });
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

describe("S5 gap loop route (mock only)", () => {
  const draft = (path: string, answers: string[], mock?: string) =>
    call(gapPOST, {
      step: "draft",
      requirement: "Tableau dashboards",
      path,
      qa: answers.map((answer, i) => ({ question: `Question ${i + 1}?`, answer })),
      mock,
    }).then((r) => r.json());

  it("questions: saved ones for the sample gaps, fixed ones for others", async () => {
    const res = await call(gapPOST, { step: "questions", requirement: "Tableau dashboards", jobPostLine: "Tableau dashboards for weekly ops reviews" });
    const { questions } = await res.json();
    expect(questions.question).toBe("The job post asks for Tableau dashboards. Have you worked with Tableau?");
    expect(questions.followUps).toHaveLength(1);
    const other = await (await call(gapPOST, { step: "questions", requirement: "German language (B1)", jobPostLine: "German language (B1)" })).json();
    expect(other.questions.question).toBe("The job post asks for German language (B1). Have you done this?");
  });

  it("questions call fails → a clear error kind (the browser then uses the fixed questions)", async () => {
    const res = await call(gapPOST, { step: "questions", requirement: "SQL", jobPostLine: "SQL", mock: "gap-busy" });
    expect(await res.json()).toEqual({ ok: false, error: "busy" });
  });

  it("an English answer → a checked line on the first try", async () => {
    const { result } = await draft("used", ["I updated a weekly Tableau board for stock returns"]);
    expect(result).toEqual({ outcome: "ok", line: "Updated a weekly Tableau board for stock returns.", leftOut: [], status: "shown", via: "first" });
  });

  it("Similar work → Related work added, never Shown", async () => {
    const { result } = await draft("similar", ["Built weekly return charts in Excel for Monday ops meetings"]);
    expect(result).toMatchObject({ outcome: "ok", status: "related" });
  });

  it("Type something else that says 'never' → declined (stays Not shown)", async () => {
    const { result } = await draft("other", ["I have never used it"]);
    expect(result).toEqual({ outcome: "declined" });
  });

  it("an invented level and number → the guard asks again, the second try passes", async () => {
    const { result } = await draft("used", ["updated a weekly board"], "draft-inflated");
    expect(result).toMatchObject({ outcome: "ok", line: "Updated a weekly board.", via: "redraft" });
    const logged = vi.mocked(console.info).mock.calls.map((c) => String(c[0]));
    expect(logged).toContain(JSON.stringify({ event: "draft_problem_level", n: 1 }));
  });

  it("Hinglish that no try turns into checked English → the edit box (never the raw Hinglish)", async () => {
    const { result } = await draft("used", ["maine excel mein weekly report banaya"]);
    expect(result).toEqual({ outcome: "needs_edit" });
  });

  it("logs never hold the user's words", async () => {
    await draft("used", ["maine excel mein weekly report banaya"]);
    const logged = vi.mocked(console.info).mock.calls.map((c) => String(c[0])).join("\n");
    expect(logged).not.toMatch(/excel|report|banaya/i);
  });

  it('"Hey", "ok", "abc" → need_more ("Tell me a bit more"), nothing drafted, no AI call', async () => {
    for (const answers of [["Hey"], ["ok"], ["abc"], ["hi", "yes"], ["asdf asdf"], ["I did it"]]) {
      const { result } = await draft("used", answers);
      expect(result).toEqual({ outcome: "need_more" });
    }
    expect((await draft("similar", ["hello there"])).result).toEqual({ outcome: "need_more" });
    expect((await draft("other", ["hey"])).result).toEqual({ outcome: "need_more" });
  });

  it("a short 'I haven't done it' on Type something else is still declined, not need_more", async () => {
    expect((await draft("other", ["nahi kiya"])).result).toEqual({ outcome: "declined" });
    expect((await draft("other", ["haven't"])).result).toEqual({ outcome: "declined" });
  });

  it("the AI returns an empty line → need_more (no redraft, no translate)", async () => {
    vi.mocked(console.info).mockClear(); // only this test's counts
    const { result } = await draft("used", ["I updated a weekly Tableau board for stock returns"], "draft-empty");
    expect(result).toEqual({ outcome: "need_more" });
    const logged = vi.mocked(console.info).mock.calls.map((c) => String(c[0]));
    expect(logged).toContain(JSON.stringify({ event: "draft_need_more", n: 1 }));
    expect(logged.some((l) => l.includes("draft_first_failed"))).toBe(false);
  });

  it("no answer at all → bad request", async () => {
    expect(await draft("used", ["   "])).toEqual({ ok: false, error: "bad_request" });
  });

  it("roles: only real resume text becomes a button", async () => {
    const requirements = await getRequirements();
    const one = await (await call(matchPOST, { resume: SAMPLE_RESUME, requirements, mock: "match-two-roles" })).json();
    const labels = (r: { roles: { label: string }[] }) => r.roles.map((x) => x.label);
    expect(labels(one)).toEqual(["Northstar Retail (2022–Present)"]); // Metro Mart is not in the sample
    expect(one.roles[0].parts).toEqual(["Operations Executive", "Northstar Retail", "2022–Present"]); // exact resume text, for S6
    const resume = `${SAMPLE_RESUME}\n\nInventory Assistant, Metro Mart (2020–2022)\n• Counted stock.`;
    const two = await (await call(matchPOST, { resume, requirements, mock: "match-two-roles" })).json();
    expect(labels(two)).toEqual(["Northstar Retail (2022–Present)", "Metro Mart (2020–2022)"]);
  });

  it("projects (fresher, Dev D2): only real resume text, and only from the resume sent", async () => {
    const requirements = await getRequirements();
    const fresher = await (await call(matchPOST, { resume: FRESHER_RESUME, requirements, mock: "match-fresher" })).json();
    expect(fresher.roles).toEqual([]);
    expect(fresher.projects.map((p: { label: string }) => p.label)).toEqual(["Inventory Tracker for College Canteen", "Delivery Delay Study"]);
    const sample = await (await call(matchPOST, { resume: SAMPLE_RESUME, requirements, mock: "match-fresher" })).json();
    expect(sample.projects).toEqual([]); // not in this resume → no buttons
  });
});