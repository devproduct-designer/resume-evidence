// Bug 18 Dec: checking showed "Too many requests" right away in mock mode.
// Cause: the mock's saved answer quotes the SAMPLE job post, so any other job
// post lost every line in the guard → "bad answer" → X1, which always said
// "Too many requests". These tests keep all three parts fixed.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as matchPOST } from "../../app/api/match/route";
import { POST as requirementsPOST } from "../../app/api/requirements/route";
import { SAMPLE_JOB_POST, SAMPLE_RESUME } from "../../components/s1Copy";
import { CheckError, fetchRequirements } from "./api";
import { isOwnSite } from "./http";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.stubEnv("AI_MODE", "mock");
  vi.stubEnv("AI_MOCK_DELAY", "0");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
});

const OWN_JOB_POST = `Warehouse Supervisor, Pune

What you'll do:
- Lead a team of 20 pickers and packers
- Plan daily dispatch schedules with transporters
- Keep stock records accurate in the WMS

Must have: 3+ years in warehouse operations`;

function post(jobPost: string, headers: Record<string, string> = {}) {
  return requirementsPOST(
    new Request("http://localhost:3000/api/requirements", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", ...headers },
      body: JSON.stringify({ jobPost }),
    }),
  );
}

describe("mock mode works with any job post", () => {
  it("a job post that isn't the sample → its own lines, not an error", async () => {
    const res = await post(OWN_JOB_POST, { origin: "http://localhost:3000" });
    expect(res.status).toBe(200);
    const { requirements } = await res.json();
    expect(requirements.map((r: { jobPostLine: string }) => r.jobPostLine)).toEqual([
      "Lead a team of 20 pickers and packers",
      "Plan daily dispatch schedules with transporters",
      "Keep stock records accurate in the WMS",
    ]);
  });

  it("its cards all ask the person: no unrelated sample lines as Shown", async () => {
    const { requirements } = await (await post(OWN_JOB_POST)).json();
    const res = await matchPOST(
      new Request("http://localhost:3000/api/match", {
        method: "POST",
        headers: { "content-type": "application/json", host: "localhost:3000" },
        body: JSON.stringify({ resume: SAMPLE_RESUME, requirements }),
      }),
    );
    const { cards } = await res.json();
    expect(cards.map((c: { status: string }) => c.status)).toEqual(["needs_input", "needs_input", "needs_input"]);
  });

  it("the sample still gets the saved answer (12 requirements)", async () => {
    const { requirements } = await (await post(SAMPLE_JOB_POST)).json();
    expect(requirements).toHaveLength(12);
  });
});

describe("own-site check: our pages pass, other sites don't", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("allows our own pages", () => {
    expect(isOwnSite(h({ host: "localhost:3000", origin: "http://localhost:3000" }))).toBe(true);
    expect(isOwnSite(h({ host: "LOCALHOST:3000", origin: "http://localhost:3000" }))).toBe(true);
    // Vercel: the proxy's host, sometimes with more than one value
    expect(isOwnSite(h({ host: "x.internal", "x-forwarded-host": "app.vercel.app, x.internal", origin: "https://app.vercel.app" }))).toBe(true);
    // The browser itself says the request came from the same site
    expect(isOwnSite(h({ host: "x.internal", origin: "https://app.vercel.app", "sec-fetch-site": "same-origin" }))).toBe(true);
    // Not from a browser page (curl, tests)
    expect(isOwnSite(h({ host: "localhost:3000" }))).toBe(true);
  });
  it("refuses other sites", () => {
    expect(isOwnSite(h({ host: "localhost:3000", origin: "https://evil.example" }))).toBe(false);
    expect(isOwnSite(h({ host: "localhost:3000", origin: "https://evil.example", "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isOwnSite(h({ host: "app.vercel.app", origin: "https://evil.vercel.app", "sec-fetch-site": "same-site" }))).toBe(false);
    expect(isOwnSite(h({ host: "localhost:3000", "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isOwnSite(h({ host: "localhost:3000", origin: "null" }))).toBe(false);
  });
  it("another site gets 400, not a crash", async () => {
    expect((await post(SAMPLE_JOB_POST, { origin: "null" })).status).toBe(400);
  });
});

describe("the browser never turns an unexpected error into 'busy'", () => {
  const kindOf = async (response: Response | Error) => {
    if (response instanceof Error) vi.spyOn(globalThis, "fetch").mockRejectedValue(response);
    else vi.spyOn(globalThis, "fetch").mockResolvedValue(response);
    try {
      await fetchRequirements("x", "", new AbortController().signal);
    } catch (error) {
      return (error as CheckError).kind;
    }
  };
  it("network failure, an HTML error page or an unknown answer → unexpected", async () => {
    expect(await kindOf(new TypeError("Failed to fetch"))).toBe("unexpected");
    expect(await kindOf(new Response("<html>500</html>", { status: 500 }))).toBe("unexpected");
    expect(await kindOf(Response.json({ ok: false, error: "weird" }, { status: 500 }))).toBe("unexpected");
  });
  it("a real busy answer from our server stays busy", async () => {
    expect(await kindOf(Response.json({ ok: false, error: "busy" }, { status: 503 }))).toBe("busy");
  });
});
