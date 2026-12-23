/*
  THE PDF (S7 "Download PDF"). Made in the browser with jsPDF: the resume
  never goes to our server.

  - Real text, not a picture: it can be selected, searched and copied, and
    ATS software can read it.
  - One classic column on A4 (lib/resume/layout.ts). The user's words and their order
    are kept; only section names are shown in capitals.
  - No highlights and no NEW tags, ever (CLAUDE.md): the PDF is drawn from the
    rows only, and `isNew` is never read here.
  - Font: Noto Sans (Dev D1), loaded only when the user downloads. It covers ₹,
    accents and most Latin, Greek and Cyrillic letters.
*/
import type { jsPDF as JsPDF } from "jspdf";
import type { ResumeLine } from "./build";
import { PRODUCT_NAME } from "../product";
import { layoutRows, spaceAbove } from "./layout";

export type PdfFonts = { regular: string; bold: string }; // TTF files as base64

// A4 in points (1 pt = 1/72 inch). Margins about 18 mm.
const PAGE = { width: 595.28, height: 841.89, margin: 50 };
const INK = { main: [33, 31, 30] as const, soft: [80, 80, 86] as const }; // text/primary, a dark grey for contacts

// Font size and line height (pt) for each kind of row.
const STYLE = {
  name: { size: 18, lead: 24, bold: true },
  contact: { size: 9.5, lead: 13, bold: false },
  heading: { size: 10.5, lead: 14, bold: true },
  role: { size: 10, lead: 14, bold: true },
  text: { size: 10, lead: 14, bold: false },
  bullet: { size: 10, lead: 14, bold: false },
} as const;

const BULLET_INDENT = 14; // the text of a bullet starts here, wrapped rows line up under it
const DATE_GAP = 12; // the least space between a role and its dates

/*
  Draws the resume and returns the PDF. JsPDFClass is passed in, so the same
  code runs in the browser (loaded on click) and in the tests (Node).
  What goes where comes from layout.ts, which the S7 preview uses too.
*/
export function makeResumePdf(JsPDFClass: typeof JsPDF, lines: ResumeLine[], fonts: PdfFonts, title: string): JsPDF {
  const doc = new JsPDFClass({ unit: "pt", format: "a4" });
  doc.addFileToVFS("NotoSans-Regular.ttf", fonts.regular);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFileToVFS("NotoSans-Bold.ttf", fonts.bold);
  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
  // File info only, never on the page. No author: the resume is the person's, not ours.
  doc.setProperties({ title, creator: PRODUCT_NAME });

  const rows = layoutRows(lines);
  const bottom = PAGE.height - PAGE.margin;
  const right = PAGE.width - PAGE.margin;
  let y = PAGE.margin;

  rows.forEach((row, index) => {
    const style = STYLE[row.kind];
    y += spaceAbove(row, rows[index - 1]);
    // A section name or a role never sits alone at the bottom of a page.
    const keepWith = row.kind === "heading" ? 50 : row.kind === "role" ? 30 : 0;
    if (y + style.lead + keepWith > bottom) {
      doc.addPage();
      y = PAGE.margin;
    }

    doc.setFont("NotoSans", style.bold ? "bold" : "normal");
    doc.setFontSize(style.size);
    const ink = row.kind === "contact" ? INK.soft : INK.main;
    doc.setTextColor(ink[0], ink[1], ink[2]);

    const centered = row.kind === "name" || row.kind === "contact";
    const x = row.kind === "bullet" ? PAGE.margin + BULLET_INDENT : PAGE.margin;
    let width = right - x;
    if (row.kind === "role" && row.right) width -= doc.getTextWidth(row.right) + DATE_GAP;
    const wrapped: string[] = doc.splitTextToSize(row.kind === "role" ? row.left : row.text, width);

    wrapped.forEach((part, i) => {
      if (y + style.lead > bottom) {
        doc.addPage();
        y = PAGE.margin;
      }
      const baseline = y + style.size; // about 80% down the row
      if (row.kind === "bullet" && i === 0) doc.text("•", PAGE.margin + 3, baseline);
      if (centered) doc.text(part, PAGE.width / 2, baseline, { align: "center" });
      else doc.text(part, x, baseline);
      // The dates: on the role's first row, against the right margin.
      if (row.kind === "role" && row.right && i === 0) doc.text(row.right, right, baseline, { align: "right" });
      y += style.lead;
    });

    // A thin rule under each section name
    if (row.kind === "heading") {
      doc.setDrawColor(INK.main[0], INK.main[1], INK.main[2]);
      doc.setLineWidth(0.6);
      doc.line(PAGE.margin, y, right, y);
    }
  });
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
