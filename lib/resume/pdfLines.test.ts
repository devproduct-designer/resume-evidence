import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isWholeResumeLine } from "../ai/guard";
import { textFromPages, type PdfItem, type PdfPage } from "./pdfLines";

// A made-up 2-page resume, printed to PDF by a browser (lib/ai/evals/long-resume.html).
const HTML = readFileSync("lib/ai/evals/long-resume.html", "utf8");
const BULLETS = [...HTML.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);

async function readPages(file: string): Promise<PdfPage[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(readFileSync(file)) }).promise;
  const pages: PdfPage[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const { items } = await page.getTextContent();
    pages.push({ items: items.filter((i) => "str" in i) as PdfItem[], width: page.view[2] });
  }
  return pages;
}

// How the text was read before: every printed row is its own line.
const asRows = (pages: PdfPage[]) =>
  pages.map((p) => p.items.map((i) => i.str + (i.hasEOL ? "\n" : "")).join("")).join("\n\n").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");

const rejected = (text: string) => BULLETS.filter((b) => !isWholeResumeLine(text, b));

describe("wrapped PDF lines", () => {
  it("every bullet of the long resume is one whole line again", async () => {
    const pages = await readPages("lib/ai/evals/long-resume.pdf");
    const text = textFromPages(pages);
    const before = rejected(asRows(pages));
    if (process.env.SHOW) process.stderr.write(`\nbullets ${BULLETS.length}, rejected before ${before.length}, after ${rejected(text).length}\n${before.join("\n")}\n---\n${text}\n`);
    expect(before.length).toBeGreaterThan(0); // the problem is real
    expect(rejected(text)).toEqual([]);
    const lines = text.split("\n");
    for (const b of BULLETS) expect(lines).toContain(`• ${b}`);
  }, 30_000);

  it("roles, headings and single lines are not joined to anything", async () => {
    const lines = textFromPages(await readPages("lib/ai/evals/long-resume.pdf")).split("\n");
    for (const l of ["Tara Velinkar", "UI/UX Designer", "Experience", "Projects", "Skills", "Education", "English, Hindi, Marathi"]) expect(lines).toContain(l);
    expect(lines.some((l) => /^UI\/UX Designer, Lendora Finance\s+Jul 2021 – Feb 2023$/.test(l))).toBe(true);
  }, 30_000);

  it("the guard is as strict as before: part of a line, or two bullets, are still rejected", async () => {
    const text = textFromPages(await readPages("lib/ai/evals/long-resume.pdf"));
    expect(isWholeResumeLine(text, BULLETS[0].slice(0, 60))).toBe(false);
    expect(isWholeResumeLine(text, `${BULLETS[0]} ${BULLETS[1]}`)).toBe(false);
    expect(isWholeResumeLine(text, BULLETS[0].replace("14 cities", "15 cities"))).toBe(false);
  }, 30_000);
});

// Small hand-made pages: one item per row, 5pt per letter, page 400 wide, left margin 50 → right margin 350.
const row = (str: string, y: number, extra: Partial<PdfItem> = {}, x = 50): PdfItem => ({ str, hasEOL: true, transform: [10, 0, 0, 10, x, y], width: str.length * 5, height: 10, fontName: "a", ...extra });
const full = "x".repeat(28) + " " + "y".repeat(28); // 57 letters = 285pt: almost at the margin

describe("when not to join", () => {
  const read = (...items: PdfItem[]) => textFromPages([{ items, width: 400 }]);

  it("a full row + the rest of it → joined", () => expect(read(row(full, 700), row("and more", 686))).toBe(`${full} and more`));
  it("a short row stays alone: the next word would have fitted", () => expect(read(row("Excel, SQL", 700), row("and more", 686))).toBe("Excel, SQL\nand more"));
  it("another font (a bold role) stays alone", () => expect(read(row(full, 700), row("and more", 686, { fontName: "b" }))).toBe(`${full}\nand more`));
  it("a bigger gap (a new block) stays alone", () => expect(read(row(full, 700), row("and more", 670))).toBe(`${full}\nand more`));
  it("a new bullet is never joined", () => expect(read(row(`• ${full}`, 700), row("• and more", 686))).toBe(`• ${full}\n• and more`));
  it("no bullet sign and a capital letter: unsure, so not joined", () => expect(read(row(full, 700), row("Next line", 686))).toBe(`${full}\nNext line`));
  it("a word cut at its own hyphen gets no extra space", () => expect(read(row("x".repeat(50) + " end-to-", 700), row("end journey", 686))).toBe("x".repeat(50) + " end-to-end journey"));
  it("Word's own bullet sign becomes a normal one", () => expect(read(row("\uF0B7 Counted stock", 700))).toBe("• Counted stock"));
  it("over a page break", () =>
    expect(textFromPages([{ items: [row(full, 60)], width: 400 }, { items: [row("and more", 700)], width: 400 }])).toBe(`${full} and more`));
});
