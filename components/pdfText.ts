// Reads the text out of a PDF, entirely in the user's browser.
// The file is never uploaded or saved anywhere.
//
// pdf.js (pdfjs-dist) does the reading. It's loaded only when this runs,
// so the first page of the app stays small and fast.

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

    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      let pageText = "";
      for (const item of content.items) {
        if (!("str" in item)) continue; // skip non-text markers
        pageText += item.str;
        if (item.hasEOL) pageText += "\n"; // end of a line in the PDF
      }
      pages.push(pageText);
    }
    await loadingTask.destroy(); // free the memory used for this PDF

    const text = tidyText(pages.join("\n\n"));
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
