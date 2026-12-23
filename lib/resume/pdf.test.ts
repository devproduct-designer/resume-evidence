import { readFileSync } from "node:fs";
import { jsPDF } from "jspdf";
import { describe, expect, it } from "vitest";
import { SAMPLE_RESUME } from "../../components/s1Copy";
import { buildResume } from "./build";
import { makeResumePdf } from "./pdf";

const fonts = {
  regular: readFileSync("public/fonts/NotoSans-Regular.ttf").toString("base64"),
  bold: readFileSync("public/fonts/NotoSans-Bold.ttf").toString("base64"),
};
const NORTHSTAR = { label: "Northstar Retail (2022–Present)", parts: ["Operations Executive", "Northstar Retail", "2022–Present"] };

// Reads the text back out of the PDF with pdf.js, like an ATS or a "select all" would.
async function textOf(pdf: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdf) }).promise;
  let text = "";
  for (let p = 1; p <= doc.numPages; p++) {
    const content = await (await doc.getPage(p)).getTextContent();
    for (const item of content.items) if ("str" in item) text += item.str + (item.hasEOL ? "\n" : " ");
  }
  return text.replace(/[ \t]+/g, " ");
}

describe("the PDF", () => {
  it("has every resume line as real (selectable) text, contacts included, and no highlight or NEW tag", async () => {
    const built = buildResume(SAMPLE_RESUME, { roles: [NORTHSTAR], projects: [] }, [
      { line: "Updated a weekly Tableau board for stock returns.", place: NORTHSTAR.label, status: "shown", order: 1 },
      { line: "Built return charts in Excel.", place: NORTHSTAR.label, status: "related", order: 2 },
    ], "top");
    const pdf = makeResumePdf(jsPDF, built.lines, fonts, "Riya Sharma Resume").output("arraybuffer");
    const text = await textOf(pdf);

    // Every word of the resume is there, in the same order (section names in capitals, "—" and "( )" dropped)
    const words = (s: string) => s.toUpperCase().match(/[\p{L}\p{N}@]+/gu) ?? [];
    expect(words(text)).toEqual(built.lines.flatMap((l) => words(l.text)));
    expect(text).not.toContain("Proofline"); // the product name is never on the page
    expect(text).toContain("+91 98XXX XXXXX");
    expect(text).toContain("riya.sharma@sample-mail.com");
    expect(text).not.toMatch(/\bNEW\b|RELATED/);
  }, 30_000);

  it("keeps ₹, accents and long resumes (more pages)", async () => {
    const long = ["José D'Souza", "jose@sample-mail.com", "", "EXPERIENCE", ...Array.from({ length: 80 }, (_, i) => `• Handled ₹${i + 1},000 petty cash entries for the café, line ${i + 1}.`)].join("\n");
    const built = buildResume(long, { roles: [], projects: [] }, [], "top");
    const doc = makeResumePdf(jsPDF, built.lines, fonts, "Jose D'Souza Resume");
    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
    const text = await textOf(doc.output("arraybuffer"));
    expect(text).toContain("José D'Souza");
    expect(text).toContain("₹80,000");
    expect(text).toContain("café, line 80.");
  }, 30_000);
});
