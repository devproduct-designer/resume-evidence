// Reads the text out of a PDF, entirely in the user's browser.
// The file is never uploaded or saved anywhere.
//
// pdf.js (pdfjs-dist) does the reading. It's loaded only when this runs,
// so the first page of the app stays small and fast.

import { textFromPages, type PdfItem, type PdfPage } from "@/lib/resume/pdfLines";

export type PdfReadResult =
  | { ok: true; text: string }
  | { ok: false }; // scanned image, password-protected, or broken file

// Fewer readable characters than this = we treat the PDF as unreadable.
const MIN_READABLE_CHARACTERS = 10;

export async function readPdfText(file: File): Promise<PdfReadResult> {
  try {
    const pdfjs = await import("pdfjs-dist");

    // pdf.js does the heavy work in a "worker" (a helper running in the
    // background), so the page doesn't freeze. We create it once.
    if (!pdfjs.GlobalWorkerOptions.workerPort) {
      pdfjs.GlobalWorkerOptions.workerPort = new Worker(
        new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
        { type: "module" },
      );
    }

    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjs.getDocument({ data });
    const pdf = await loadingTask.promise;

    const pages: PdfPage[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      // Text only (no markers), with its place on the page: that's how a bullet
      // printed on 2 or 3 rows is put back together (lib/resume/pdfLines.ts).
      pages.push({ items: content.items.filter((i) => "str" in i) as PdfItem[], width: page.view[2] });
    }
    await loadingTask.destroy(); // free the memory used for this PDF

    const text = tidyText(textFromPages(pages));
    if (text.replace(/\s/g, "").length < MIN_READABLE_CHARACTERS) {
      return { ok: false }; // no real text: probably a scanned image
    }
    return { ok: true, text };
  } catch {
    // Password-protected (PasswordException) or not a valid PDF.
    return { ok: false };
  }
}

// Removes trailing spaces on each line and extra blank lines.
function tidyText(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
