/*
  PDF TEXT → WHOLE LINES (S2, in the browser).

  A PDF has no idea what a "bullet" is: a long bullet is just 2 or 3 printed
  rows. The check compares whole lines, so a bullet cut into rows could be
  rejected although it is really in the resume. Here the rows are joined back.

  Two rows are joined only when the page itself shows they belong together:
  - same font and size, same left edge, normal line distance (or a page break);
  - the first row is "full": the next row's first word would not have fitted;
  - the next row doesn't start with a bullet sign.
  If unsure, the rows stay apart (as before). Words are never changed.
*/

// The parts of a pdf.js text item we use.
export type PdfItem = { str: string; hasEOL: boolean; transform: number[]; width: number; height: number; fontName: string };
export type PdfPage = { items: PdfItem[]; width: number };

type Row = {
  text: string;
  page: number;
  x: number; // left edge of the words (after the bullet sign)
  right: number;
  y: number;
  size: number;
  font: string; // font of the words, so a bold role never joins the text under it
  bullet: boolean;
  tabbed: boolean; // a big gap inside the row: "Company        2021 – 2023"
};

// Bullet signs seen in PDFs. \uF000-\uF0FF: Word's Symbol / Wingdings bullets.
const SIGN = /^\s*(?:[•●○◦▪▫■□‣▸►➢➤✓✔·∙*–-]|[\uF000-\uF0FF])(?:\s+|$)/;
const SYMBOL_BULLET = /^(\s*)[\uF000-\uF0FF](?=\s|$)/;

const EDGE = 3; // points: rows this close to each other share a left edge

function readRows(pages: PdfPage[]): (Row | null)[] {
  const rows: (Row | null)[] = [];
  pages.forEach((page, p) => {
    if (p > 0) rows.push(null); // a blank line between pages
    let parts: PdfItem[] = [];
    const flush = () => {
      rows.push(toRow(parts, p));
      parts = [];
    };
    for (const item of page.items) {
      parts.push(item);
      if (item.hasEOL) flush();
    }
    if (parts.length) flush();
  });
  return rows;
}

function toRow(parts: PdfItem[], page: number): Row | null {
  const text = parts.map((i) => i.str).join("").replace(/\s+$/, "").replace(SYMBOL_BULLET, "$1•");
  if (!text.trim()) return null;
  const solid = parts.filter((i) => i.str.trim());
  const bullet = SIGN.test(text);
  // The first item with words in it. The sign can be an item of its own ("•"), or share one ("• Built…").
  const words = (bullet && solid[0].str.trim().length <= 1 && solid[1]) || solid[0];
  const last = solid[solid.length - 1];
  const size = words.height || Math.abs(words.transform[3]) || 10;
  let x = words.transform[4];
  const inOne = bullet && words === solid[0] ? SIGN.exec(words.str)?.[0].length ?? 0 : 0;
  if (inOne) x += (words.width / words.str.length) * inOne; // roughly where the words start
  const between = parts.slice(parts.indexOf(words) + 1, parts.lastIndexOf(last));
  return {
    text,
    page,
    x,
    right: last.transform[4] + last.width,
    y: words.transform[5],
    size,
    font: words.fontName,
    bullet,
    tabbed: between.some((i) => !i.str.trim() && i.width > size * 2),
  };
}

function belongs(prev: Row, next: Row, margin: number): boolean {
  if (next.bullet || prev.tabbed || next.tabbed) return false;
  if (prev.font !== next.font || Math.abs(prev.size - next.size) > 0.5) return false;
  if (Math.abs(prev.x - next.x) > (prev.bullet ? EDGE * 2 : EDGE)) return false;
  if (prev.page === next.page) {
    const gap = prev.y - next.y;
    if (gap <= 0 || gap > prev.size * 2) return false;
  } else if (next.page !== prev.page + 1) return false;
  // Without a bullet sign to help, a new sentence could be a new line: only "…and / clinic software" is joined.
  if (!prev.bullet && !/^[\p{Ll}(&]/u.test(next.text.trim())) return false;
  // Full row? The next word (plus a space) would have crossed the right margin.
  const perLetter = (next.right - next.x) / Math.max(next.text.trim().length, 1);
  const word = next.text.trim().split(/\s/)[0].length;
  return prev.right + perLetter * (word + 1) > margin - prev.size * 0.5;
}

// "end-to-" + "end journey" → "end-to-end journey"; "front-" + "and back-end" keeps its space.
function glue(a: string, b: string): string {
  const next = b.trim();
  const hyphen = /\p{L}-$/u.test(a) && /^\p{Ll}/u.test(next) && !/^(and|or|to)\b/.test(next);
  return a + (hyphen ? "" : " ") + next;
}

export function textFromPages(pages: PdfPage[]): string {
  const rows = readRows(pages);
  // Right margin of each page: the mirror of the left one, or the longest row if that goes further.
  const margins = pages.map((page, p) => {
    const own = rows.filter((r): r is Row => r?.page === p);
    if (!own.length) return page.width;
    const left = Math.min(...own.map((r) => r.x));
    return Math.max(page.width - left, ...own.map((r) => r.right));
  });

  const out: string[] = [];
  let prev: Row | null = null; // the last row with words
  let blanks = 0;
  for (const row of rows) {
    if (!row) {
      blanks++;
      continue;
    }
    // A blank in between is fine only at a page break (then it's our own blank line).
    const near: boolean = blanks === 0 || (prev !== null && prev.page !== row.page);
    if (prev && near && belongs(prev, row, margins[prev.page])) {
      out[out.length - 1] = glue(out[out.length - 1], row.text);
      prev = { ...row, bullet: prev.bullet }; // still the same bullet
    } else {
      if (blanks && out.length) out.push("");
      out.push(row.text);
      prev = row;
    }
    blanks = 0;
  }
  return out.join("\n").trim();
}
