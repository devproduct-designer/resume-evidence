/*
  THE PDF (S7 "Download PDF"). Made in the browser with jsPDF: the resume
  never goes to our server.

  - Real text, not a picture: it can be selected, searched and copied, and
    ATS software can read it.
  - One clean column on A4. The user's words, order and casing are kept as written.
  - No highlights and no NEW tags, ever (CLAUDE.md): the PDF is drawn from the
    lines only, and `isNew` is never read here.
  - Font: Noto Sans (Dev D1), loaded only when the user downloads. It covers ₹,
    accents and most Latin, Greek and Cyrillic letters.
*/
import type { jsPDF as JsPDF } from "jspdf";
import type { ResumeLine } from "./build";

export type PdfFonts = { regular: string; bold: string }; // TTF files as base64

// A4 in points (1 pt = 1/72 inch). Margins about 18 mm.
const PAGE = { width: 595.28, height: 841.89, margin: 50 };
const TEXT_WIDTH = PAGE.width - PAGE.margin * 2;
const INK = { main: [33, 31, 30] as const, soft: [80, 80, 86] as const }; // text/primary, a dark grey for contacts

// Font size and line height (pt) for each kind of line.
const STYLE = {
  name: { size: 18, lead: 24, bold: true },
  contact: { size: 9.5, lead: 13, bold: false },
  heading: { size: 10.5, lead: 14, bold: true },
  role: { size: 10, lead: 14, bold: true },
  text: { size: 10, lead: 14, bold: false },
  bullet: { size: 10, lead: 14, bold: false },
} as const;

const BULLET_INDENT = 14; // the text of a bullet starts here, wrapped lines line up under it

/*
  Draws the resume and returns the PDF. JsPDFClass is passed in, so the same
  code runs in the browser (loaded on click) and in the tests (Node).
*/
export function makeResumePdf(JsPDFClass: typeof JsPDF, lines: ResumeLine[], fonts: PdfFonts, title: string): JsPDF {
  const doc = new JsPDFClass({ unit: "pt", format: "a4" });
  doc.addFileToVFS("NotoSans-Regular.ttf", fonts.regular);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFileToVFS("NotoSans-Bold.ttf", fonts.bold);
  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
  doc.setProperties({ title });

  let y = PAGE.margin;
  let lastWasBlank = true; // no gap at the very top

  // A new page when the next line would not fit.
  const room = (needed: number) => {
    if (y + needed > PAGE.height - PAGE.margin) {
      doc.addPage();
      y = PAGE.margin;
    }
  };

  for (const line of lines) {
    if (line.kind === "blank") {
      if (!lastWasBlank) y += 6; // many blank lines in a row = one small gap
      lastWasBlank = true;
      continue;
    }
    lastWasBlank = false;
    const style = STYLE[line.kind];
    doc.setFont("NotoSans", style.bold ? "bold" : "normal");
    doc.setFontSize(style.size);
    const ink = line.kind === "contact" ? INK.soft : INK.main;
    doc.setTextColor(ink[0], ink[1], ink[2]);

    if (line.kind === "heading") y += 6; // a little air above each section
    const x = line.kind === "bullet" ? PAGE.margin + BULLET_INDENT : PAGE.margin;
    const width = line.kind === "bullet" ? TEXT_WIDTH - BULLET_INDENT : TEXT_WIDTH;
    const wrapped: string[] = doc.splitTextToSize(line.text.trim(), width);

    wrapped.forEach((part, i) => {
      room(style.lead);
      // baseline: about 80% down the line box
      const baseline = y + style.size;
      if (line.kind === "bullet" && i === 0) doc.text(line.bullet ?? "•", PAGE.margin + 3, baseline);
      doc.text(part, x, baseline);
      y += style.lead;
    });

    // A thin rule under each section heading (like JPG 7)
    if (line.kind === "heading") {
      doc.setDrawColor(INK.main[0], INK.main[1], INK.main[2]);
      doc.setLineWidth(0.6);
      doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);
      y += 6;
    }
    if (line.kind === "name") y += 2;
  }
  return doc;
}

// ---------- Browser only ----------

let fontsCache: Promise<PdfFonts> | null = null;

// The two font files, fetched once (only after "Download PDF" is pressed).
function loadFonts(): Promise<PdfFonts> {
  const toBase64 = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error("font");
    const bytes = new Uint8Array(await res.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  };
  fontsCache ??= Promise.all([toBase64("/fonts/NotoSans-Regular.ttf"), toBase64("/fonts/NotoSans-Bold.ttf")])
    .then(([regular, bold]) => ({ regular, bold }))
    .catch((error) => {
      fontsCache = null; // try again next time
      throw error;
    });
  return fontsCache;
}

// "Download PDF": loads jsPDF + the fonts, draws the PDF, and saves it with the person's name.
export async function downloadResumePdf(lines: ResumeLine[], fileName: string): Promise<void> {
  const [{ jsPDF }, fonts] = await Promise.all([import("jspdf"), loadFonts()]);
  const doc = makeResumePdf(jsPDF, lines, fonts, fileName.replace(/_/g, " ").replace(/\.pdf$/, ""));
  const url = URL.createObjectURL(doc.output("blob"));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
