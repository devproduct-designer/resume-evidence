/*
  THE LOOK OF THE RESUME (S7). One place decides it, and both the preview and
  the PDF draw from it, so they always match.

  Classic one-column layout: name and contact line in the middle, section names
  in capitals with a thin rule, role + company in bold on the left with the
  dates on the right, bullets under it.

  Only the LOOK changes here: capitals, bold, and where the dates sit. Every
  word stays, in its order. Signs that only separated the parts ("—", "( )")
  are dropped. "Copy text" doesn't use this file: it stays as written.
*/
import type { ResumeLine } from "./build";

export type Row =
  | { kind: "name" | "contact" | "text"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "role"; left: string; right: string; tight?: boolean } // right = the dates ("" if none). tight = 2nd line of the same role
  | { kind: "bullet"; text: string; isNew?: "shown" | "related" };

// Space above each kind of row, in points (the preview uses the same numbers).
export const SPACE = { heading: 12, afterHeading: 4, role: 7, bullet: 2, text: 2 };

// ---------- Dates at the end of a line ----------

const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?,?\\s+";
const DAY = `(?:${MONTH}|\\d{1,2}/)?(?:19|20)\\d{2}`;
const DATE = `${DAY}(?:\\s*(?:[-–—]|to|until)\\s*(?:${DAY}|\\d{2}|present|current|now|today|till date|ongoing))?`;
const DATE_AT_END = new RegExp(`^(.*?)[\\s,|·•–—-]*[(\\[]?\\s*\\b(${DATE})\\s*[)\\]]?\\s*$`, "i");

/*
  "Product Designer, Northwheel (Mar 2023 – Present)" → the role and its dates.
  null when the line has no date at its end, or is a sentence ("…launched in 2022").
*/
export function splitDate(text: string): { left: string; right: string } | null {
  const t = text.trim();
  if (t.length > 120) return null;
  const m = DATE_AT_END.exec(t);
  if (!m) return null;
  const left = m[1].replace(/[\s,|·•–—(-]+$/, "");
  if (/\b(in|from|since|by|of|until|between|during|and|to)$/i.test(left)) return null;
  return { left, right: m[2].trim() };
}

// ---------- Section names ----------

const SECTION =
  "(?:(?:professional|work|relevant) )?(?:experience|employment|work history|education|academic projects|personal projects|projects?|(?:key |technical |core )?skills|professional summary|summary|profile|career objective|objective|certifications?|courses|achievements|awards|languages|interests|hobbies|internships?|volunteering|publications|references|personal details|strengths)";
// "EXPERIENCE — Operations Executive, Northstar Retail" or "Skills: Excel, SQL": the name, then the rest.
const HEADING_AND_MORE = new RegExp(`^(${SECTION}(?:\\s*(?:&|and|/)\\s*[\\p{L}]+)?)\\s*(?::|\\s[-–—|]\\s)\\s*(\\S.*)$`, "iu");

function headingRows(text: string): Row[] {
  const t = text.trim();
  const m = HEADING_AND_MORE.exec(t);
  if (m) {
    const date = splitDate(m[2]);
    return [
      { kind: "heading", text: m[1].toUpperCase() },
      date?.left ? { kind: "role", ...date } : { kind: "text", text: m[2] },
    ];
  }
  const name = t.replace(/\s*:$/, "");
  // A longer line that only starts like a section ("Experience with SQL in 3 teams") is normal text.
  if (name !== name.toUpperCase() && name.split(/\s+/).length > 5) return [{ kind: "text", text: t }];
  return [{ kind: "heading", text: name.toUpperCase() }];
}

// ---------- All rows ----------

export function layoutRows(lines: ResumeLine[]): Row[] {
  const rows: Row[] = [];
  let blankBefore = true;
  for (const l of lines) {
    if (l.kind === "blank") {
      blankBefore = true;
      continue;
    }
    const last = rows[rows.length - 1];
    if (l.kind === "bullet") rows.push({ kind: "bullet", text: l.text.trim(), ...(l.isNew && { isNew: l.isNew }) });
    else if (l.kind === "heading") rows.push(...headingRows(l.text));
    else if (l.kind === "name" || l.kind === "contact") rows.push({ kind: l.kind, text: l.text.trim() });
    else {
      const date = splitDate(l.text);
      // "Operations Executive" with "Northstar Retail · 2022–Present" under it:
      // the dates go up, to the right of the first line.
      const title =
        date && !blankBefore && last && ((last.kind === "text" && isTitle(last.text)) || (last.kind === "role" && !last.right)) ? last : null;
      if (title) {
        rows[rows.length - 1] = { kind: "role", left: title.kind === "role" ? title.left : (title as { text: string }).text, right: date!.right };
        if (date!.left) rows.push({ kind: "role", left: date!.left, right: "", tight: true });
      } else if (date?.left) rows.push({ kind: "role", ...date });
      else if (l.kind === "role") rows.push({ kind: "role", left: l.text.trim(), right: "" });
      else rows.push({ kind: "text", text: l.text.trim() });
    }
    blankBefore = false;
  }
  return rows;
}

// Short, not a sentence, not a list with a label ("Tools: Figma, Sketch").
const isTitle = (text: string) => text.length <= 60 && !/[.:;]/.test(text);

// Space above a row (points), looking at the row before it.
export function spaceAbove(row: Row, before: Row | undefined): number {
  if (!before) return 0;
  if (before.kind === "heading") return SPACE.afterHeading;
  if (row.kind === "heading") return SPACE.heading;
  if (row.kind === "role") return row.tight ? 0 : SPACE.role;
  if (row.kind === "bullet" || row.kind === "text") return SPACE.bullet;
  return 0;
}
