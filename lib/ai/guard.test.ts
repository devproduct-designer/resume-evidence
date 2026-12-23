import { describe, expect, it } from "vitest";
import { SAMPLE_JOB_POST, SAMPLE_RESUME } from "../../components/s1Copy";
import { hideContactDetails } from "../../components/s2s3Copy";
import { countStatuses, orderGaps } from "./counts";
import {
  blockerDetail,
  findJobPostSpan,
  guardMatches,
  guardRequirements,
  isWholeResumeLine,
  saysMustHave,
  gapStatus,
  skippedLinesAsJobPost,
  toFit,
  uncoveredRequirementLines,
  addMissedRequirements,
  dropDuplicateBlockers,
} from "./guard";
import { ASTROTALK, EVAL_CASES, SCRUBSY } from "./evals/evalSet";
import type { Blocker, Requirement } from "./types";

// A job post written as a paragraph, not bullets.
const PARAGRAPH_POST = `Data Analyst
We are looking for an analyst to join our team. You will build weekly dashboards in Tableau. Strong SQL is required. Experience with Python is a plus.`;

describe("job-post span", () => {
  it("accepts a whole bullet, with or without the bullet sign", () => {
    expect(findJobPostSpan(SAMPLE_JOB_POST, "• SQL queries for reporting daily stockouts")).toBe(5);
    expect(findJobPostSpan(SAMPLE_JOB_POST, "SQL queries for reporting daily stockouts")).toBe(5);
  });

  it("accepts one full sentence from a paragraph", () => {
    expect(findJobPostSpan(PARAGRAPH_POST, "Strong SQL is required.")).toBe(1);
    expect(findJobPostSpan(PARAGRAPH_POST, "You will build weekly dashboards in Tableau. Strong SQL is required.")).toBe(1);
  });

  it("ignores extra spaces and line breaks, nothing else", () => {
    expect(findJobPostSpan(PARAGRAPH_POST, "Strong   SQL\nis required.")).toBe(1);
  });

  it("rejects half a sentence or half a bullet", () => {
    expect(findJobPostSpan(PARAGRAPH_POST, "Strong SQL")).toBe(-1);
    expect(findJobPostSpan(PARAGRAPH_POST, "SQL is required.")).toBe(-1);
    expect(findJobPostSpan(SAMPLE_JOB_POST, "SQL queries for reporting")).toBe(-1);
  });

  it("rejects text that isn't in the job post word for word", () => {
    expect(findJobPostSpan(SAMPLE_JOB_POST, "SQL queries for reporting daily stock-outs")).toBe(-1);
    expect(findJobPostSpan(SAMPLE_JOB_POST, "5+ years of supply chain experience")).toBe(-1);
    expect(findJobPostSpan(SAMPLE_JOB_POST, "")).toBe(-1);
  });
});

describe("must-have", () => {
  it("is true only when the job post says must have / required", () => {
    expect(saysMustHave(SAMPLE_JOB_POST, "Must-have: Daily vendor follow-ups for transport delays", 4)).toBe(true);
    expect(saysMustHave(PARAGRAPH_POST, "Strong SQL is required.", 1)).toBe(true);
    expect(saysMustHave(SAMPLE_JOB_POST, "SQL queries for reporting daily stockouts", 5)).toBe(false);
    // "Requirements:" is not "required"
    expect(saysMustHave(SAMPLE_JOB_POST, "Tableau dashboards for weekly ops reviews", 6)).toBe(false);
  });

  it("a heading covers every item under it, even without bullet signs (Astrotalk layout)", () => {
    // Pasted list: no bullet signs, a leading space, blank line after the heading.
    const post = [
      "Key Responsibilities",
      "",
      " Call astrologers to schedule interviews.",
      " Maintain proper records and track the status of assigned cases.",
      "",
      "Required Skills",
      "",
      " Good communication and interpersonal skills.",
      " Strong attention to detail.",
      " Basic knowledge of MS Excel/Google Sheets.",
      " Good judgment and problem-solving skills.",
      " Ability to handle sensitive conversations professionally.",
      "",
      "About Company: Astrotalk is an online platform for astrology consultation.",
    ].join("\n");
    const lineOf = (text: string) => findJobPostSpan(post, text);
    const required = [
      "Good communication and interpersonal skills.",
      "Strong attention to detail.",
      "Basic knowledge of MS Excel/Google Sheets.",
      "Good judgment and problem-solving skills.",
      "Ability to handle sensitive conversations professionally.",
    ];
    for (const item of required) expect(saysMustHave(post, item, lineOf(item))).toBe(true);
    // Responsibilities are not must-have.
    const duty = "Maintain proper records and track the status of assigned cases.";
    expect(saysMustHave(post, duty, lineOf(duty))).toBe(false);
  });

  it("'Mandatory Requirement' is must-have, 'Additional Requirement' is not (Scrubsy layout)", () => {
    // Pasted list: empty "*" lines, lines with only spaces, trailing spaces.
    const post = [
      "Requirements",
      "",
      "What We Are Looking For",
      "  ",
      "Mandatory Requirement",
      "",
      "*  ",
      "* 2 to 5 years of experience in warehouse operations, e-commerce fulfilment, or logistics – any hands-on ops role count  ",
      " ",
      "* Proficiency in Google Workspace and Microsoft Office  ",
      " ",
      "*  Comfortable working in warehouse environment  ",
      "",
      "  ",
      "Additional Requirement",
      "",
      "*  ",
      "* Prior experience in D2C, e-commerce or startup  ",
      " ",
      "* AI Adaptability",
    ].join("\n");
    const mustHave = (text: string) => saysMustHave(post, text, findJobPostSpan(post, text));
    expect(mustHave("2 to 5 years of experience in warehouse operations, e-commerce fulfilment, or logistics – any hands-on ops role count")).toBe(true);
    expect(mustHave("Proficiency in Google Workspace and Microsoft Office")).toBe(true);
    expect(mustHave("Comfortable working in warehouse environment")).toBe(true);
    expect(mustHave("Prior experience in D2C, e-commerce or startup")).toBe(false);
    expect(mustHave("AI Adaptability")).toBe(false);
  });

  it("'essential' counts; 'requirements' alone does not", () => {
    expect(saysMustHave("Essential skills:\n• SQL", "SQL", 1)).toBe(true);
    expect(saysMustHave("Requirements:\n• SQL", "SQL", 1)).toBe(false);
  });

  it("a later heading ends the must-have section", () => {
    const post = "Required:\nExcel\nSQL\n\nNice to have:\nPython";
    expect(saysMustHave(post, "SQL", 2)).toBe(true);
    expect(saysMustHave(post, "Python", 5)).toBe(false);
  });

  it("reads a must-have heading above a list", () => {
    const post = "Role\n\nMust have:\n• Excel\n• SQL\n\nNice to have:\n• Python";
    expect(saysMustHave(post, "SQL", 4)).toBe(true);
    expect(saysMustHave(post, "Python", 7)).toBe(false);
  });
});

describe("coverage (eval set job posts, no AI)", () => {
  for (const c of EVAL_CASES) {
    const all = c.expected.map((e) => e.line);

    it(`${c.name}: every requirement line is a requirement line`, () => {
      // Nothing quoted → every expected line (and only those) is uncovered.
      expect(uncoveredRequirementLines(c.jobPost, []).sort()).toEqual([...all].sort());
    });

    it(`${c.name}: all quoted → 0 uncovered; one skipped → 1`, () => {
      expect(uncoveredRequirementLines(c.jobPost, all)).toEqual([]);
      expect(uncoveredRequirementLines(c.jobPost, all.slice(1))).toEqual([all[0]]);
    });

    it(`${c.name}: must-have matches the expected tags`, () => {
      for (const e of c.expected) {
        expect(saysMustHave(c.jobPost, e.line, findJobPostSpan(c.jobPost, e.line)), e.line).toBe(e.mustHave);
      }
    });
  }
});

describe("stage 1 fixes: re-ask and duplicate blockers", () => {
  const all = ASTROTALK.expected.map((e) => e.line);
  const item = (line: string, must = false) => ({ requirement: line.slice(0, 20), job_post_line: line, must_have: must });

  it("re-ask adds only the skipped lines, in job-post order, ids renumbered", () => {
    // First answer skipped the first two bullets (like eval run #2).
    const first = guardRequirements(ASTROTALK.jobPost, { requirements: all.slice(2).map((l) => item(l)), blockers: [] });
    const missed = uncoveredRequirementLines(ASTROTALK.jobPost, first.requirements.map((r) => r.jobPostLine));
    expect(missed).toEqual(all.slice(0, 2));
    expect(skippedLinesAsJobPost(missed)).toBe(`- ${all[0]}\n- ${all[1]}`);

    // The re-ask answers those two, plus one already-covered line and one reworded (fake) quote.
    const merged = addMissedRequirements(ASTROTALK.jobPost, first, {
      requirements: [item(all[0]), item(all[1]), item(all[5]), item("Phone astrologers to book interviews.")],
      blockers: [],
    });
    expect(merged.requirements.map((r) => r.jobPostLine)).toEqual(all); // 10, in order
    expect(merged.requirements.map((r) => r.id)).toEqual(all.map((_, i) => `r${i + 1}`));
    expect(merged.rejections.job_post_line_rejected).toBe(1); // the reworded quote
    // Must-have still comes from the real heading, not from the short re-ask text.
    expect(merged.requirements.filter((r) => r.mustHave)).toHaveLength(5);
    expect(uncoveredRequirementLines(ASTROTALK.jobPost, merged.requirements.map((r) => r.jobPostLine))).toEqual([]);
  });

  it("years of experience is always a card, never a blocker", () => {
    const years = SCRUBSY.expected.find((e) => e.line.startsWith("2 to 5 years"))!.line;
    const priorities = SCRUBSY.expected.find((e) => e.line.startsWith("Ability to manage"))!.line;
    const { requirements, blockers, rejections } = guardRequirements(SCRUBSY.jobPost, {
      requirements: [item(priorities, true)],
      blockers: [{ kind: "level", job_post_line: years, detail: "" }],
    });
    expect(blockers).toEqual([]);
    expect(rejections.years_blocker_moved).toBe(1);
    // Moved in job-post order (years comes first), must-have from the "Mandatory" heading.
    expect(requirements.map((r) => [r.id, r.requirement, r.mustHave])).toEqual([
      ["r1", "2 to 5 years of experience in warehouse operations", true],
      ["r2", priorities.slice(0, 20), true],
    ]);
    // A real level blocker (job title) stays.
    const senior = guardRequirements("We are hiring a Senior Analyst.\n- SQL", {
      requirements: [],
      blockers: [{ kind: "level", job_post_line: "We are hiring a Senior Analyst.", detail: "Senior" }],
    });
    expect(senior.blockers).toHaveLength(1);
  });

  it("a requirement line can't also be a blocker", () => {
    const warehouse = SCRUBSY.expected.find((e) => e.line.startsWith("Comfortable working"))!.line;
    const { requirements, blockers } = guardRequirements(SCRUBSY.jobPost, {
      requirements: [item(warehouse, true)],
      blockers: [{ kind: "location", job_post_line: warehouse, detail: "" }],
    });
    expect(blockers).toHaveLength(1);
    expect(dropDuplicateBlockers(requirements, blockers)).toEqual({ blockers: [], removed: 1 });
    // A blocker on its own line stays.
    const other: Blocker[] = [{ kind: "location", jobPostLine: "Based in Pune" }];
    expect(dropDuplicateBlockers(requirements, other)).toEqual({ blockers: other, removed: 0 });
  });
});

describe("resume line", () => {
  it("accepts a whole line, with or without the bullet sign", () => {
    expect(isWholeResumeLine(SAMPLE_RESUME, "Scheduled shifts and daily handovers for 5 warehouse associates.")).toBe(true);
    expect(isWholeResumeLine(SAMPLE_RESUME, "• Scheduled shifts and daily handovers for 5 warehouse associates.")).toBe(true);
  });

  it("accepts the job title line with dates (used for years of experience)", () => {
    expect(isWholeResumeLine(SAMPLE_RESUME, "EXPERIENCE — Operations Executive, Northstar Retail (2022–Present)")).toBe(true);
  });

  it("accepts one bullet that the PDF wrapped onto two lines", () => {
    const wrapped = "• Built weekly inventory trackers in Excel using pivot tables\nand VLOOKUP for 3 regional warehouses.\n• Next bullet";
    expect(isWholeResumeLine(wrapped, "Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional warehouses.")).toBe(true);
  });

  it("rejects part of a line, two bullets joined, and changed words", () => {
    expect(isWholeResumeLine(SAMPLE_RESUME, "Scheduled shifts and daily handovers")).toBe(false);
    expect(
      isWholeResumeLine(
        SAMPLE_RESUME,
        "Scheduled shifts and daily handovers for 5 warehouse associates. Worked with 4 warehouse leads and finance to reconcile monthly stock counts.",
      ),
    ).toBe(false);
    expect(isWholeResumeLine(SAMPLE_RESUME, "Led shifts and daily handovers for 5 warehouse associates.")).toBe(false);
    // Other bullet signs are signs too: the words must still be the whole line, and two bullets never join
    const signs = "➢ Counted stock.\n✓ Packed orders.\n\uF0B7 Checked bills.";
    for (const q of ["Counted stock.", "Packed orders.", "Checked bills."]) expect(isWholeResumeLine(signs, q)).toBe(true);
    expect(isWholeResumeLine(signs, "Counted stock. Packed orders.")).toBe(false);
    expect(isWholeResumeLine(signs, "Counted")).toBe(false);
  });
});

describe("blocker detail", () => {
  const line = "Operations Analyst — Supply & Inventory (On-site, Berlin) [Sample]";
  it("keeps the AI's words only when they are in the line, as whole words", () => {
    expect(blockerDetail(line, "On-site, Berlin")).toBe("On-site, Berlin");
    expect(blockerDetail(line, "(On-site, Berlin)")).toBe("On-site, Berlin"); // brackets taken off
    expect(blockerDetail(line, "On-site in Berlin")).toBe(""); // changed words
    expect(blockerDetail(line, "Berl")).toBe(""); // part of a word
    expect(blockerDetail(line, "")).toBe("");
    expect(blockerDetail(line, line)).toBe(""); // the whole line adds nothing
  });
});

describe("guardRequirements", () => {  it("drops invented lines, fixes must-have, numbers what's left", () => {
    const { requirements, blockers, rejections } = guardRequirements(SAMPLE_JOB_POST, {
      requirements: [
        { requirement: "Excel pivot tables & VLOOKUP", job_post_line: "• Must-have: Excel pivot tables & VLOOKUP for inventory tracking", must_have: true },
        { requirement: "SQL queries", job_post_line: "SQL queries for reporting daily stockouts", must_have: true }, // wrong must-have
        { requirement: "5+ years experience", job_post_line: "5+ years of supply chain experience", must_have: false }, // invented
      ],
      blockers: [
        { kind: "location", job_post_line: "Operations Analyst — Supply & Inventory (On-site, Berlin) [Sample]", detail: "(On-site, Berlin)" },
        { kind: "level", job_post_line: "Senior level only", detail: "Senior" }, // invented
      ],
    });
    expect(requirements.map((r) => [r.id, r.mustHave])).toEqual([["r1", true], ["r2", false]]);
    expect(blockers).toEqual([
      { kind: "location", jobPostLine: "Operations Analyst — Supply & Inventory (On-site, Berlin) [Sample]", detail: "On-site, Berlin" },
    ]);
    expect(rejections).toEqual({ job_post_line_rejected: 2, must_have_corrected: 1, years_blocker_moved: 0 });
  });
});

const PROFILE = {
  current_role: "Operations Executive",
  profile_clear: true,
  resume_field: "warehouse operations",
  job_field: "warehouse operations",
  fields_match: true,
};

describe("guardMatches", () => {
  const reqs: Requirement[] = [
    { id: "r1", requirement: "Excel", jobPostLine: "x", mustHave: true },
    { id: "r2", requirement: "Shifts", jobPostLine: "x", mustHave: false },
    { id: "r3", requirement: "Tableau", jobPostLine: "x", mustHave: false },
    { id: "r4", requirement: "SAP", jobPostLine: "x", mustHave: true },
    { id: "r5", requirement: "German", jobPostLine: "x", mustHave: false },
  ];

  it("keeps real lines, turns related into a suggestion, rejects invented lines", () => {
    const { cards, rejections } = guardMatches(SAMPLE_RESUME, reqs, {
      profile: PROFILE,
      roles: [], projects: [],
      matches: [
        { requirement_id: "r1", status: "shown", resume_line: "Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional warehouses.", gap_category: "profile_normal", hint_line: "" },
        { requirement_id: "r2", status: "related", resume_line: "Scheduled shifts and daily handovers for 5 warehouse associates.", gap_category: "profile_normal", hint_line: "" },
        { requirement_id: "r3", status: "shown", resume_line: "Built Tableau dashboards for weekly reviews.", gap_category: "named_item", hint_line: "" }, // invented
        { requirement_id: "r5", status: "gap", resume_line: "anything", gap_category: "soft_skill", hint_line: "" },
        { requirement_id: "r99", status: "shown", resume_line: "unknown id", gap_category: "profile_normal", hint_line: "" },
      ],
    });
    expect(cards.map((c) => c.status)).toEqual(["shown", "needs_input", "not_shown", "not_shown", "needs_input"]);
    expect(cards.map((c) => c.gapCategory)).toEqual([null, "profile_normal", "named_item", null, "soft_skill"]);
    expect(cards[0].resumeLine).toBe("Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional warehouses.");
    expect(cards[1]).toMatchObject({ resumeLine: null, suggestion: "Scheduled shifts and daily handovers for 5 warehouse associates." });
    expect(cards[4]).toMatchObject({ resumeLine: null, suggestion: null });
    expect(rejections).toEqual({ resume_line_rejected: 1, match_missing: 1, hint_line_rejected: 0 });

    // Counts: AI "related" never counts as related or shown.
    expect(countStatuses(cards)).toEqual({ shown: 1, related: 0, needsInput: 2, notShown: 2, total: 5 });
    // Gaps: must-haves first, then needs input before not shown.
    expect(orderGaps(cards)).toEqual(["r4", "r2", "r5", "r3"]);
  });

  it("a named item's hint must be a real resume line, or it is no hint", () => {
    const sql = "Wrote SQL queries to pull daily order delays and stockout reports from warehouse tables.";
    const { cards, rejections } = guardMatches(SAMPLE_RESUME, reqs.slice(0, 3), {
      profile: PROFILE,
      roles: [], projects: [],
      matches: [
        { requirement_id: "r1", status: "gap", resume_line: "", gap_category: "named_item", hint_line: sql },
        { requirement_id: "r2", status: "gap", resume_line: "", gap_category: "named_item", hint_line: "Ran the SAP rollout." }, // invented
        { requirement_id: "r3", status: "gap", resume_line: "", gap_category: "named_item", hint_line: "" }, // none
      ],
    });
    expect(cards.map((c) => [c.status, c.gapCategory, c.hintLine])).toEqual([
      ["needs_input", "named_item", sql],
      ["not_shown", "named_item", null],
      ["not_shown", "named_item", null],
    ]);
    expect(rejections.hint_line_rejected).toBe(1); // the invented one (an empty line is just "no hint")
  });

  it("code applies Dev's one rule: not shown only in 2 cases", () => {
    const matchOk = { profileClear: true, fieldsMatch: true, hasHint: false };
    const otherField = { profileClear: true, fieldsMatch: false, hasHint: false };
    // 1. Named item: no hint → not shown; real hint → ask.
    expect(gapStatus("named_item", matchOk)).toBe("not_shown");
    expect(gapStatus("named_item", { ...matchOk, hasHint: true })).toBe("needs_input");
    // 2. Core work of the job's field: not shown only when the fields don't match, even with a hint.
    expect(gapStatus("job_field_core", otherField)).toBe("not_shown");
    expect(gapStatus("job_field_core", { ...otherField, hasHint: true })).toBe("not_shown");
    expect(gapStatus("job_field_core", matchOk)).toBe("needs_input");
    // Everything else: ask, even when the fields don't match.
    for (const c of ["soft_skill", "profile_normal", "other"] as const) {
      expect(gapStatus(c, otherField)).toBe("needs_input");
    }
    // Fresher / unclear profile: always ask.
    expect(gapStatus("named_item", { ...otherField, profileClear: false })).toBe("needs_input");
    expect(gapStatus("job_field_core", { ...otherField, profileClear: false })).toBe("needs_input");
  });

  it("field note: only when fields differ AND the profile is clear", () => {
    expect(toFit(PROFILE)).toMatchObject({ fieldsMatch: true, showFieldNote: false });
    expect(toFit({ ...PROFILE, fields_match: false })).toMatchObject({ fieldsMatch: false, showFieldNote: true });
    // Fresher / unclear profile: never a field note, even if the AI says "no match".
    expect(toFit({ ...PROFILE, profile_clear: false, fields_match: false }).showFieldNote).toBe(false);
  });

  it("checks lines against the text that was sent (contacts hidden)", () => {
    const sent = hideContactDetails(SAMPLE_RESUME);
    expect(sent).toContain("Delhi, India · [hidden] · [hidden]");
    expect(sent).not.toContain("riya.sharma@sample-mail.com");
    expect(isWholeResumeLine(sent, "Delhi, India · +91 98XXX XXXXX · riya.sharma@sample-mail.com")).toBe(false);
  });
});
