import { describe, expect, it } from "vitest";
import { SAMPLE_RESUME } from "../../components/s1Copy";
import { FRESHER_RESUME } from "../ai/fixtures";
import type { Place } from "../ai/types";
import { buildResume, fileNameFor, newLinesText, readLines, type NewLine } from "./build";

const NORTHSTAR: Place = { label: "Northstar Retail (2022–Present)", parts: ["Operations Executive", "Northstar Retail", "2022–Present"] };
const SAMPLE_PLACES = { roles: [NORTHSTAR], projects: [] };
const line = (text: string, place: string, order: number, status: "shown" | "related" = "shown"): NewLine => ({ line: text, place, status, order });

// The plain text, one line per item, for easy checks.
const plainLines = (text: string) => text.split("\n");

describe("build resume: nothing added", () => {
  it("0 lines → exactly the same text", () => {
    expect(buildResume(SAMPLE_RESUME, SAMPLE_PLACES, [], "top").plain).toBe(SAMPLE_RESUME);
    const crlf = SAMPLE_RESUME.replace(/\n/g, "\r\n");
    expect(buildResume(crlf, SAMPLE_PLACES, [], "end").plain).toBe(crlf); // even the line endings
  });
});

describe("build resume: under the role", () => {
  const added = [line("Updated a weekly Tableau board.", NORTHSTAR.label, 1), line("Checked weekly reorder quantities.", NORTHSTAR.label, 2)];

  it("top of the role: above the first bullet, in the order added", () => {
    const out = plainLines(buildResume(SAMPLE_RESUME, SAMPLE_PLACES, added, "top").plain);
    const i = out.findIndex((l) => l.startsWith("EXPERIENCE"));
    expect(out[i + 1]).toBe("• Updated a weekly Tableau board.");
    expect(out[i + 2]).toBe("• Checked weekly reorder quantities.");
    expect(out[i + 3]).toMatch(/^• Built weekly inventory trackers/);
  });

  it("end of the role: after its last line", () => {
    const out = plainLines(buildResume(SAMPLE_RESUME, SAMPLE_PLACES, added, "end").plain);
    expect(out.slice(-2)).toEqual(["• Updated a weekly Tableau board.", "• Checked weekly reorder quantities."]);
  });

  it("every other line stays as written, with the contact details", () => {
    const built = buildResume(SAMPLE_RESUME, SAMPLE_PLACES, added, "top").plain;
    for (const l of plainLines(SAMPLE_RESUME)) expect(built).toContain(l);
    expect(built).toContain("riya.sharma@sample-mail.com");
    expect(plainLines(built).length).toBe(plainLines(SAMPLE_RESUME).length + 2);
  });

  it("new lines are marked (for the preview only), with their kind", () => {
    const built = buildResume(SAMPLE_RESUME, SAMPLE_PLACES, [line("Built return charts in Excel.", NORTHSTAR.label, 1, "related")], "top");
    expect(built.lines.filter((l) => l.isNew)).toEqual([{ text: "Built return charts in Excel.", kind: "bullet", bullet: "•", isNew: "related" }]);
    expect(built.plain).not.toMatch(/NEW/);
  });
});

describe("build resume: two roles, each line under its own", () => {
  const resume = `Asha Rao
asha@sample-mail.com · +91 90000 00000

WORK EXPERIENCE
Operations Executive
Northstar Retail · 2022–Present
- Built weekly trackers.
- Wrote SQL queries.

Inventory Assistant, Metro Mart (2020–2022)
- Counted stock.

EDUCATION
B.Com (2020)`;
  const roles: Place[] = [
    { label: "Northstar Retail (2022–Present)", parts: ["Operations Executive", "Northstar Retail", "2022–Present"] },
    { label: "Metro Mart (2020–2022)", parts: ["Inventory Assistant", "Metro Mart", "2020–2022"] },
  ];
  const added = [line("Updated a Tableau board.", roles[1].label, 1), line("Checked reorder quantities.", roles[0].label, 2)];

  it("top: under each role's header (2-line header too), with the role's own bullet sign", () => {
    const out = plainLines(buildResume(resume, { roles, projects: [] }, added, "top").plain);
    expect(out[out.indexOf("Northstar Retail · 2022–Present") + 1]).toBe("- Checked reorder quantities.");
    expect(out[out.indexOf("Inventory Assistant, Metro Mart (2020–2022)") + 1]).toBe("- Updated a Tableau board.");
  });

  it("end: after each role's last bullet, before the blank line and the next section", () => {
    const out = plainLines(buildResume(resume, { roles, projects: [] }, added, "end").plain);
    expect(out[out.indexOf("- Wrote SQL queries.") + 1]).toBe("- Checked reorder quantities.");
    expect(out[out.indexOf("- Counted stock.") + 1]).toBe("- Updated a Tableau board.");
    expect(out[out.indexOf("- Updated a Tableau board.") + 2]).toBe("EDUCATION");
  });
});

describe("copy new lines", () => {
  const text = (resume: string, roles: Place[], added: NewLine[], placement: "top" | "end" = "top") =>
    newLinesText(buildResume(resume, { roles, projects: [] }, added, placement).groups);

  it("the sample: only the new lines, under the role without dates", () => {
    const added = [line("Updated a Tableau board.", NORTHSTAR.label, 1), line("Ran event shifts.", NORTHSTAR.label, 2, "related")];
    const want = "Under: Operations Executive, Northstar Retail\n• Updated a Tableau board.\n• Ran event shifts.";
    expect(text(SAMPLE_RESUME, [NORTHSTAR], added)).toBe(want);
    expect(text(SAMPLE_RESUME, [NORTHSTAR], added, "end")).toBe(want);
  });

  it("two roles (one on 2 lines) and Skills: in resume order", () => {
    const resume = "Asha Rao\n\nEXPERIENCE\nUI/UX Designer\nPixelcraft Studio · 2022–Present\n- Drew screens.\nIntern, Kestrel (2021)\n- Made icons.\n\nSKILLS\nFigma";
    const roles: Place[] = [
      { label: "P", parts: ["UI/UX Designer", "Pixelcraft Studio", "2022–Present"] },
      { label: "K", parts: ["Intern", "Kestrel", "2021"] },
    ];
    expect(text(resume, roles, [line("C.", "", 1), line("B.", "K", 2), line("A.", "P", 3)])).toBe(
      "Under: UI/UX Designer, Pixelcraft Studio\n• A.\n\nUnder: Intern, Kestrel\n• B.\n\nUnder: Skills\n• C.",
    );
  });

  it("no role and no Skills section", () => {
    expect(text("Neha Singh\n\nEDUCATION\nB.A. (2024)", [], [line("Answered calls.", "", 1)])).toBe("At the end of your resume:\n• Answered calls.");
  });
});

describe("build resume: a role the AI didn't list", () => {
  it("end: the line stays under its own role, not under the next one", () => {
    const resume = "Asha Rao\n\nEXPERIENCE\nDesigner, Acme (2021 – 2023)\n• Drew screens.\nJunior Designer, Kestrel 2019 – 2021\n• Made websites.";
    const role: Place = { label: "Acme", parts: ["Designer", "Acme", "2021 – 2023"] };
    const out = plainLines(buildResume(resume, { roles: [role], projects: [] }, [line("Tested forms.", "Acme", 1)], "end").plain);
    expect(out[out.indexOf("• Drew screens.") + 1]).toBe("• Tested forms.");
  });
});

describe("build resume: no role (Dev D2)", () => {
  const projects: Place[] = [
    { label: "Inventory Tracker for College Canteen", parts: ["Inventory Tracker for College Canteen"] },
    { label: "Delivery Delay Study", parts: ["Delivery Delay Study"] },
  ];

  it("under the project the user picked", () => {
    const out = plainLines(buildResume(FRESHER_RESUME, { roles: [], projects }, [line("Shared stock counts each week.", projects[1].label, 1)], "end").plain);
    expect(out[out.indexOf("• Followed up with 6 local vendors daily to note late deliveries.") + 1]).toBe("• Shared stock counts each week.");
  });

  it("no project fits ('') → the Skills section", () => {
    const out = plainLines(buildResume(FRESHER_RESUME, { roles: [], projects }, [line("Used Google Sheets formulas.", "", 1)], "end").plain);
    expect(out.slice(-2)).toEqual(["Excel, SQL, Google Sheets", "• Used Google Sheets formulas."]);
    const top = plainLines(buildResume(FRESHER_RESUME, { roles: [], projects }, [line("Used Google Sheets formulas.", "", 1)], "top").plain);
    expect(top[top.indexOf("SKILLS") + 1]).toBe("• Used Google Sheets formulas.");
  });

  it("no Skills section either → the end of the resume", () => {
    const resume = "Neha Singh\nneha@sample-mail.com\n\nEDUCATION\nB.A. (2024)\n\n";
    const out = plainLines(buildResume(resume, { roles: [], projects: [] }, [line("Answered customer calls.", "", 1)], "top").plain);
    expect(out[out.indexOf("B.A. (2024)") + 1]).toBe("• Answered customer calls.");
  });
});

describe("reading the resume", () => {
  it("name, contact, headings, bullets", () => {
    const kinds = readLines(SAMPLE_RESUME).map((l) => l.kind);
    expect(kinds.slice(0, 5)).toEqual(["name", "contact", "blank", "heading", "bullet"]);
  });

  it("file name from the person's name", () => {
    expect(fileNameFor(readLines(SAMPLE_RESUME))).toBe("Riya_Sharma_Resume.pdf");
    expect(fileNameFor(readLines("Riya Sharma\nriya@x.com"))).toBe("Riya_Sharma_Resume.pdf");
    expect(fileNameFor(readLines("Experienced operations professional with 5 years…"))).toBe("Resume.pdf");
  });
});
