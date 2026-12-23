/*
  RESUME BUILDER (S6 / S7). Runs in the browser only: the resume never goes to our server.

  Takes the resume text the user checked in S2 (it still has the phone and
  email: hiding only changed what was SENT for checking) and puts the new lines
  in, under the role (or project) each one was given.

  Rules (CLAUDE.md + Dev's S6 decisions):
  - 0 new lines → the resume stays EXACTLY as it was (same text, character for character).
  - Every other line of the resume is kept as written. We never re-word, re-order or re-case.
  - "Top of the role" (default): just above the role's first bullet.
    "End of the role": after the role's last line.
  - No role / place not found (Dev D2): the Skills / Key Skills section, else the end of the resume.
  - A new line uses the bullet sign the role already uses ("•", "-", "*"), or "•".
*/
import type { Place } from "../ai/types";
import { layoutRows, splitDate } from "./layout";

export type Placement = "top" | "end";

// A line the user added in the gap loop. place = the role / project label, or "" (→ Skills).
export type NewLine = { line: string; place: string; status: "shown" | "related"; order: number };

// One line of the final resume, with a kind for the preview and the PDF.
export type LineKind = "name" | "contact" | "heading" | "role" | "bullet" | "text" | "blank";
export type ResumeLine = {
  text: string; // the line as written (for bullets: without the bullet sign)
  kind: LineKind;
  bullet?: string; // the bullet sign, for kind "bullet"
  isNew?: "shown" | "related"; // a line added in the gap loop (highlight in the preview only)
};

// The new lines of one place, for "Copy new lines". under = the role as the resume says it,
// without the dates; "" = no role and no Skills section (the end of the resume).
export type NewLineGroup = { under: string; lines: string[] };

export type BuiltResume = { lines: ResumeLine[]; plain: string; groups: NewLineGroup[] };

// ---------- Reading the lines ----------

const BULLET = /^\s*([•●○◦▪▫■□‣▸►➢➤✓✔∙\-*–·]|[\uF000-\uF0FF])\s+(.*)$/;
// Section names a resume usually has (with or without a colon).
const SECTION_WORDS =
  /^(professional |work |relevant )?(experience|employment|work history|education|projects?|academic projects|skills|key skills|technical skills|core skills|summary|profile|objective|career objective|certifications?|courses|achievements|awards|languages|interests|hobbies|internships?|volunteering|publications|references|personal details|strengths)\b/i;
const SKILLS_HEADING = /\b(key |technical |core )?skills\b/i;

const flat = (s: string) => s.replace(/\s+/g, " ").trim();

function isHeading(text: string): boolean {
  const t = text.trim().replace(/:$/, "");
  if (!t || t.length > 90) return false;
  if (SECTION_WORDS.test(t)) return true;
  // A short line in capitals ("WORK HISTORY"), not a name line with digits or @.
  const letters = t.replace(/[^A-Za-z]/g, "");
  return t.length <= 40 && letters.length >= 4 && letters === letters.toUpperCase() && !/[@\d]/.test(t);
}

function looksLikeContact(text: string): boolean {
  return /@|\d{5}|linkedin|github|www\.|https?:/i.test(text) || /[·|•]/.test(text);
}

function looksLikeName(text: string): boolean {
  const t = text.trim();
  return t.length > 0 && t.length <= 40 && /^[\p{L} .'-]+$/u.test(t) && t.split(/\s+/).length <= 5;
}

// A short line at the top with the contact details just under it: the person's title or city.
function isHeaderLine(raw: string[], i: number): boolean {
  if (raw[i].trim().length > 60 || /\.\s*$/.test(raw[i]) || splitDate(raw[i])) return false;
  for (let j = i + 1; j < raw.length && j <= i + 3; j++) {
    if (BULLET.test(raw[j]) || isHeading(raw[j])) return false;
    if (/@|\d{5}|linkedin|www\.|https?:/i.test(raw[j])) return true;
  }
  return false;
}

// Splits the text into lines and gives each a kind. Exported for tests.
export function readLines(text: string): ResumeLine[] {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  let nameDone = false;
  let headerZone = true; // the lines at the top, before the first section
  return raw.map((line, i): ResumeLine => {
    if (!line.trim()) return { text: line, kind: "blank" };
    const b = BULLET.exec(line);
    if (b) {
      headerZone = false;
      return { text: b[2], kind: "bullet", bullet: b[1] };
    }
    if (!nameDone) {
      nameDone = true;
      if (looksLikeName(line)) return { text: line, kind: "name" };
    }
    if (isHeading(line)) {
      headerZone = false;
      return { text: line, kind: "heading" };
    }
    if (headerZone && (looksLikeContact(line) || isHeaderLine(raw, i))) return { text: line, kind: "contact" };
    headerZone = false;
    return { text: line, kind: "text" };
  });
}

// ---------- Finding a place (role or project) ----------

// The line where a place starts: the line holding most of its parts (earliest wins). -1 if none.
function findPlace(lines: ResumeLine[], place: Place): number {
  let best = -1;
  let bestScore = 0;
  lines.forEach((l, i) => {
    if (l.kind === "bullet" || l.kind === "blank") return;
    const text = flat(l.text);
    const score = place.parts.filter((p) => p && text.includes(flat(p))).length;
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  });
  // The job title can be on the line above ("UI/UX Designer" / "Pixelcraft Studio · 2022–Present").
  const above = lines[best - 1];
  if (above && above.kind !== "bullet" && above.kind !== "heading" && above.kind !== "blank") {
    if (place.parts.some((p) => p && flat(above.text).includes(flat(p)))) return best - 1;
  }
  return best;
}

/*
  A place's block: from its start line to just before the next place, the next
  section heading, or the end. Returns where "top" and "end" are, and its bullet sign.
*/
function blockOf(lines: ResumeLine[], start: number, otherStarts: number[], place?: Place) {
  let stop = lines.length;
  let bulletSeen = false;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].kind === "bullet") bulletSeen = true;
    // After this role's bullets, a line with dates is the next role, even if the AI didn't list it.
    const nextRole = bulletSeen && lines[i].kind === "text" && splitDate(lines[i].text) !== null;
    if (lines[i].kind === "heading" || otherStarts.includes(i) || nextRole) {
      stop = i;
      break;
    }
  }
  // The header can take 2 lines ("Operations Executive" / "Northstar Retail · 2022–Present").
  let afterHeader = start + 1;
  while (
    place &&
    afterHeader < stop &&
    lines[afterHeader].kind !== "bullet" &&
    place.parts.some((p) => flat(lines[afterHeader].text).includes(flat(p)))
  ) {
    afterHeader++;
  }
  const inBlock = lines.slice(start + 1, stop);
  const firstBullet = inBlock.findIndex((l) => l.kind === "bullet");
  let last = stop - 1;
  while (last > start && lines[last].kind === "blank") last--;
  return {
    top: firstBullet >= 0 ? start + 1 + firstBullet : afterHeader,
    end: Math.max(last + 1, afterHeader),
    headerEnd: afterHeader,
    bullet: firstBullet >= 0 ? inBlock[firstBullet].bullet! : "•",
  };
}

// ---------- Building ----------

export function buildResume(
  text: string,
  places: { roles: Place[]; projects: Place[] },
  added: NewLine[],
  placement: Placement,
): BuiltResume {
  const lines = readLines(text);
  const all = [...places.roles, ...places.projects];
  const starts = new Map<string, number>();
  for (const p of all) {
    const i = findPlace(lines, p);
    if (i >= 0) starts.set(p.label, i);
  }
  for (const i of starts.values()) if (lines[i].kind === "text") lines[i] = { ...lines[i], kind: "role" };
  const startList = [...starts.values()];

  // Dev's rule: 0 lines added → the resume stays exactly as it was.
  if (added.length === 0) return { lines, plain: text, groups: [] };

  // Where each new line goes, as "insert before line index n".
  type Insert = { at: number; line: ResumeLine; order: number };
  const inserts: Insert[] = [];
  const groups = new Map<number, NewLineGroup>(); // key = the line where the place starts
  for (const a of [...added].sort((x, y) => x.order - y.order)) {
    const start = a.place ? starts.get(a.place) : undefined;
    let at: number;
    let bullet = "•";
    let key = lines.length;
    let under = "";
    if (start !== undefined) {
      const block = blockOf(lines, start, startList, all.find((p) => p.label === a.place));
      at = placement === "top" ? block.top : block.end;
      bullet = block.bullet;
      key = start;
      under = roleName(lines.slice(start, block.headerEnd));
    } else {
      // Dev D2: Skills / Key Skills, else the end of the resume.
      const skills = lines.findIndex((l) => l.kind === "heading" && SKILLS_HEADING.test(l.text));
      if (skills >= 0) {
        const block = blockOf(lines, skills, []);
        at = placement === "top" ? skills + 1 : block.end;
        bullet = block.bullet;
        key = skills;
        under = "Skills";
      } else {
        let last = lines.length - 1;
        while (last >= 0 && lines[last].kind === "blank") last--;
        at = last + 1;
      }
    }
    const group = groups.get(key) ?? { under, lines: [] };
    group.lines.push(a.line);
    groups.set(key, group);
    inserts.push({ at, order: a.order, line: { text: a.line, kind: "bullet", bullet, isNew: a.status } });
  }

  // Put them in. Lines for the same spot stay in the order they were added.
  const out: ResumeLine[] = [];
  for (let i = 0; i <= lines.length; i++) {
    for (const ins of inserts.filter((x) => x.at === i)) out.push(ins.line);
    if (i < lines.length) out.push(lines[i]);
  }
  const inOrder = [...groups].sort(([a], [b]) => a - b).map(([, group]) => group); // as in the resume
  return { lines: out, plain: toPlain(out), groups: inOrder };
}

// "EXPERIENCE — Operations Executive, Northstar Retail (2022–Present)" → "Operations Executive, Northstar Retail"
function roleName(header: ResumeLine[]): string {
  const rows = layoutRows(header);
  const names = rows.flatMap((r) => (r.kind === "role" ? [r.left] : r.kind === "text" ? [r.text] : []));
  return names.join(", ") || flat(header[0].text);
}

// The resume as plain text (Copy text). No highlights, no NEW tags.
export function toPlain(lines: ResumeLine[]): string {
  return lines.map((l) => (l.kind === "bullet" ? `${l.bullet} ${l.text}` : l.text)).join("\n");
}

// Only the new lines, under the role they belong to (S7 "Copy new lines").
export function newLinesText(groups: NewLineGroup[]): string {
  return groups
    .map((g) => [g.under ? `Under: ${g.under}` : "At the end of your resume:", ...g.lines.map((l) => `• ${l}`)].join("\n"))
    .join("\n\n");
}

// "RIYA SHARMA" → "Riya_Sharma_Resume.pdf". No name found → "Resume.pdf".
export function fileNameFor(lines: ResumeLine[]): string {
  const name = lines.find((l) => l.kind === "name")?.text.trim();
  if (!name) return "Resume.pdf";
  const words = name
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}'-]/gu, ""))
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
  return words.length ? `${words.join("_")}_Resume.pdf` : "Resume.pdf";
}
