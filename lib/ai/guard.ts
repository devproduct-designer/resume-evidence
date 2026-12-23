import type { MatchAnswer, RequirementsAnswer } from "./schemas";
import type { Blocker, Card, Fit, GapCategory, Place, Requirement } from "./types";
import { MAX_REQUIREMENTS } from "./schemas";

/*
  NEVER-INVENT GUARD (CLAUDE.md). Runs in code on every AI answer, live or mock.
  The AI is never trusted to quote correctly: every quoted text must exist in
  what the user gave us, or it is thrown away.

  Small differences that are NOT words are ignored: extra spaces, line breaks,
  and bullet signs (•, -, *, 1.) at the start of a line. Every word, letter and
  punctuation mark must match exactly.
*/

// A bullet sign at the start of a line: "• ", "- ", "* ", "➢ ", "✓ ", "1. ", "2) " …
// (\uF000-\uF0FF: Word's own bullet signs, in text copied from a PDF)
// Also a bullet sign alone on its line ("*"), as some pasted job posts have.
const BULLET = /^\s*(?:[•●○◦▪▫■□‣▸►➢➤✓✔·∙*–-]|[\uF000-\uF0FF]|\d+[.)])(?:\s+|$)/;
// The job post's own must-have words (CLAUDE.md): "must have" / "must-have",
// "required" (not "requirements"), "mandatory", "essential". Any capitals.
const MUST_HAVE = /must[\s-]*have|\brequired\b|\bmandatory\b|\bessential\b/i;

// "  •  Built   weekly trackers " → "Built weekly trackers"
export function cleanLine(line: string): string {
  return line.replace(BULLET, "").replace(/\s+/g, " ").trim();
}

// ---------- Job post: an exact continuous span ----------

/*
  The job-post text must be an exact, continuous piece of the job post that
  starts and ends at a natural break: the start/end of a line (a bullet), or
  the start/end of a sentence. So it is always at least one full sentence or
  bullet, and job posts written as paragraphs work too.
  Returns the index of the line where the span starts, or -1 if not found.
*/
export function findJobPostSpan(jobPost: string, span: string): number {
  const wanted = cleanLine(span);
  if (!wanted) return -1;

  // One flat string of all non-empty lines, cleaned, joined with single spaces.
  // We remember where each line starts and ends inside it.
  const lines = jobPost.split(/\r?\n/);
  const pieces: { line: number; start: number; end: number }[] = [];
  let flat = "";
  lines.forEach((raw, line) => {
    const text = cleanLine(raw);
    if (!text) return;
    if (flat) flat += " ";
    pieces.push({ line, start: flat.length, end: flat.length + text.length });
    flat += text;
  });

  // Where a span may start / end: line starts/ends and sentence starts/ends.
  const starts = new Set(pieces.map((p) => p.start));
  const ends = new Set(pieces.map((p) => p.end));
  for (const m of flat.matchAll(/[.!?](\s+)/g)) {
    ends.add(m.index + 1); // right after the full stop
    starts.add(m.index + m[0].length); // the next sentence
  }
  if (/[.!?]$/.test(flat)) ends.add(flat.length);

  // Look at every place the text appears, keep the first one on natural breaks.
  for (let at = flat.indexOf(wanted); at !== -1; at = flat.indexOf(wanted, at + 1)) {
    if (starts.has(at) && ends.has(at + wanted.length)) {
      return pieces.findLast((p) => p.start <= at)!.line;
    }
  }
  return -1;
}

/*
  Is line i a heading like "Requirements:", "Must have:" or "Required Skills"?
  - ends with ":"  → heading
  - or: short (8 words or fewer), no full stop at the end, and EITHER it starts
    its own block (the line above is empty, or it's the first line) OR a
    bulleted list comes right after it (like "Key Responsibilities" directly
    under "About the job").
  List items are never headings: they have a bullet sign, or they follow
  another line directly (like " Strong attention to detail." under a heading).
*/
function isHeading(lines: string[], i: number): boolean {
  const line = lines[i];
  const text = line.trim();
  if (!text || BULLET.test(line)) return false;
  if (text.endsWith(":")) return true;
  if (text.split(/\s+/).length > 8 || /[.!?]$/.test(text)) return false;
  const startsBlock = i === 0 || !lines[i - 1].trim();
  return startsBlock || nextLineIsBullet(lines, i);
}

// The next line with text (skipping empty ones) starts with a bullet sign.
function nextLineIsBullet(lines: string[], i: number): boolean {
  for (let j = i + 1; j < lines.length; j++) {
    if (lines[j].trim()) return BULLET.test(lines[j]);
  }
  return false;
}

/*
  Must-have only if the job post itself says so: in the quoted text, or in the
  nearest heading above it (e.g. "Required Skills" over a list). Never guessed.
  We walk up past blank lines and the other items of the same list, to the
  first heading. That heading decides for every item under it.
*/
export function saysMustHave(jobPost: string, span: string, lineIndex: number): boolean {
  if (MUST_HAVE.test(span)) return true;
  const lines = jobPost.split(/\r?\n/);
  for (let i = lineIndex - 1; i >= 0; i--) {
    if (isHeading(lines, i)) return MUST_HAVE.test(lines[i]); // nearest heading decides
  }
  return false; // no heading above
}

// ---------- Coverage: did stage 1 miss a requirement line? ----------

// Headings whose list items are things the role asks for.
const REQUIREMENT_HEADING =
  /requir|responsib|qualif|skill|must|mandatory|essential|looking for|dut(y|ies)|what you|experience|competenc/i;

// "About Company: …", "Brief: …" — a short label, a colon, then text on the same line.
const INLINE_LABEL = /^([A-Z][A-Za-z &/]{1,30}):\s+\S/;

// Does this requirement quote cover this job-post line? (Same text, or one inside the other.)
export function coversLine(jobPostLine: string, line: string): boolean {
  const a = cleanLine(jobPostLine);
  const b = cleanLine(line);
  return !!a && !!b && (a.includes(b) || b.includes(a));
}

/*
  Lines under requirement-type headings ("Key Responsibilities", "Mandatory
  Requirement"…) that no requirement quotes. The AI can't invent a line past
  the guard, but it can SKIP one: this counts those. Count only, never fixed
  automatically (Dev's decision). Returns the lines for tests/evals; the route
  logs only the number.
*/
export function uncoveredRequirementLines(jobPost: string, quoted: string[]): string[] {
  const lines = jobPost.split(/\r?\n/);
  const uncovered: string[] = [];
  let inRequirementSection = false;
  lines.forEach((line, i) => {
    if (isHeading(lines, i)) {
      inRequirementSection = REQUIREMENT_HEADING.test(line);
      return;
    }
    // A paragraph with its own label, like "About Company: Astrotalk is…",
    // starts a new section too (a requirement one only if the label says so).
    const label = INLINE_LABEL.exec(line.trim());
    if (label) inRequirementSection = REQUIREMENT_HEADING.test(label[1]);
    const text = cleanLine(line);
    if (!inRequirementSection || !text) return; // empty "*" lines too
    if (!quoted.some((q) => coversLine(q, text))) uncovered.push(text);
  });
  return uncovered;
}

// ---------- Resume: whole lines only ----------

/*
  A resume quote must be one whole line of the resume, or the lines of ONE
  bullet that the PDF wrapped onto several lines (the next lines don't start
  with a bullet sign). Never a part of a line, never two bullets joined.
*/
export function isWholeResumeLine(resume: string, quote: string): boolean {
  const wanted = cleanLine(quote);
  if (!wanted) return false;
  const raw = resume.split(/\r?\n/);
  const clean = raw.map(cleanLine);
  for (let i = 0; i < raw.length; i++) {
    if (!clean[i]) continue;
    let joined = clean[i];
    if (joined === wanted) return true;
    // Up to 3 wrapped lines of the same bullet.
    for (let j = i + 1; j < raw.length && j <= i + 3; j++) {
      if (!clean[j] || BULLET.test(raw[j])) break;
      joined += " " + clean[j];
      if (joined === wanted) return true;
    }
  }
  return false;
}

// ---------- Stage 1 ----------

export type Rejections = Record<string, number>; // event name → how many (anonymous)

export function guardRequirements(
  jobPost: string,
  answer: RequirementsAnswer,
): { requirements: Requirement[]; blockers: Blocker[]; rejections: Rejections } {
  const rejections: Rejections = { job_post_line_rejected: 0, must_have_corrected: 0 };
  const requirements: Requirement[] = [];

  for (const item of answer.requirements) {
    if (requirements.length >= MAX_REQUIREMENTS) break;
    const lineIndex = findJobPostSpan(jobPost, item.job_post_line);
    // Not in the job post word for word → drop the requirement.
    if (lineIndex === -1 || !item.requirement.trim()) {
      rejections.job_post_line_rejected++;
      continue;
    }
    const jobPostLine = cleanLine(item.job_post_line);
    const mustHave = saysMustHave(jobPost, jobPostLine, lineIndex);
    if (item.must_have !== mustHave) rejections.must_have_corrected++;
    requirements.push({
      id: `r${requirements.length + 1}`,
      requirement: item.requirement.trim(),
      jobPostLine,
      mustHave, // decided by code, not by the AI
    });
  }

  const realBlockers: Blocker[] = answer.blockers
    .filter((b) => findJobPostSpan(jobPost, b.job_post_line) !== -1)
    .map((b) => {
      const jobPostLine = cleanLine(b.job_post_line);
      return { kind: b.kind, jobPostLine, detail: blockerDetail(jobPostLine, b.detail ?? "") };
    });
  rejections.job_post_line_rejected += answer.blockers.length - realBlockers.length;

  // Years of experience is always a card, never a blocker (Dev's rule): a
  // blocker line that asks for years becomes a requirement instead.
  rejections.years_blocker_moved = 0;
  const blockers: Blocker[] = [];
  for (const b of realBlockers) {
    const years = YEARS.exec(b.jobPostLine);
    if (!years) {
      blockers.push(b);
      continue;
    }
    rejections.years_blocker_moved++;
    if (requirements.some((r) => coversLine(r.jobPostLine, b.jobPostLine))) continue; // already a card
    requirements.push({
      id: "",
      requirement: years[0].trim(), // the job post's own words, e.g. "2 to 5 years of experience in warehouse operations"
      jobPostLine: b.jobPostLine,
      mustHave: saysMustHave(jobPost, b.jobPostLine, findJobPostSpan(jobPost, b.jobPostLine)),
    });
  }

  return { requirements: inJobPostOrder(jobPost, requirements), blockers, rejections };
}

/*
  Blocker detail: the AI's few words ("On-site, Berlin") must be found in the
  blocker's job-post line, exactly, as whole words. Otherwise "" (S4 then shows
  the whole line). Brackets around it are taken off: "(On-site, Berlin)" → "On-site, Berlin".
*/
export function blockerDetail(jobPostLine: string, detail: string): string {
  if (cleanLine(detail) === jobPostLine) return ""; // the whole line adds nothing
  const words = cleanLine(detail).replace(/^[([{]\s*/, "").replace(/\s*[)\]}]$/, "").trim();
  if (!words) return "";
  const at = jobPostLine.indexOf(words);
  if (at === -1) return "";
  const before = jobPostLine[at - 1] ?? " ";
  const after = jobPostLine[at + words.length] ?? " ";
  const wordChar = /[\p{L}\p{N}]/u;
  return wordChar.test(before) || wordChar.test(after) ? "" : words;
}

// "2 to 5 years of experience in X", "3+ years", "5-7 yrs": up to the first comma / dash / full stop.
const YEARS = /\d+\s*(?:\+|(?:to|-|–)\s*\d+\s*\+?)?\s*(?:years?|yrs?)\b[^,.;–]*/i;

// Job-post order, then fresh ids r1, r2… (ids are given by code, never by the AI).
function inJobPostOrder(jobPost: string, requirements: Requirement[]): Requirement[] {
  return requirements
    .map((r, i) => ({ r, pos: findJobPostSpan(jobPost, r.jobPostLine), i }))
    .sort((a, b) => a.pos - b.pos || a.i - b.i)
    .slice(0, MAX_REQUIREMENTS)
    .map(({ r }, i) => ({ ...r, id: `r${i + 1}` }));
}

type Stage1 = { requirements: Requirement[]; blockers: Blocker[] };

/*
  Re-ask: stage 1 skipped some requirement lines, so the route asked the AI
  again with ONLY those lines. The new answer goes through the same guard,
  checked against the FULL job post (so quotes must be real and must-have still
  comes from the real headings). Only lines not already covered are added.
  Then everything is put back in job-post order and numbered r1, r2…
*/
export function addMissedRequirements(
  jobPost: string,
  first: Stage1,
  retryAnswer: RequirementsAnswer,
): Stage1 & { rejections: Rejections } {
  const retry = guardRequirements(jobPost, retryAnswer);
  const isNew = (line: string, have: { jobPostLine: string }[]) => !have.some((h) => coversLine(h.jobPostLine, line));

  const all = [...first.requirements];
  for (const r of retry.requirements) if (isNew(r.jobPostLine, all)) all.push(r);
  const blockers = [...first.blockers];
  for (const b of retry.blockers) if (isNew(b.jobPostLine, blockers)) blockers.push(b);

  // Job-post order, then fresh ids (stage 2 hasn't run yet, so ids can change).
  return { requirements: inJobPostOrder(jobPost, all), blockers, rejections: retry.rejections };
}

// The bullets a re-ask sends: only the skipped lines, one per bullet.
export function skippedLinesAsJobPost(lines: string[]): string {
  return lines.map((l) => `- ${l}`).join("\n");
}

/*
  A line is either a requirement card or a blocker flag, never both (Dev's
  rule). When the AI puts the same line in both ("2 to 5 years…" as a card
  AND a level blocker), the card stays and the blocker is removed.
*/
export function dropDuplicateBlockers(requirements: Requirement[], blockers: Blocker[]): { blockers: Blocker[]; removed: number } {
  const kept = blockers.filter((b) => !requirements.some((r) => coversLine(r.jobPostLine, b.jobPostLine)));
  return { blockers: kept, removed: blockers.length - kept.length };
}

// ---------- Stage 2 ----------

/*
  Gap status is set by CODE (Dev's one general rule). Not shown ONLY when:
  1. named_item (tool, platform, certification, industry) with no real hint line
  2. job_field_core while fields_match is false (even if a weak hint exists)
  Everything else → Needs your input. Fresher or unclear profile → always
  Needs your input (CLAUDE.md).
*/
export function gapStatus(
  category: GapCategory,
  { profileClear, fieldsMatch, hasHint }: { profileClear: boolean; fieldsMatch: boolean; hasHint: boolean },
): "needs_input" | "not_shown" {
  if (!profileClear) return "needs_input";
  if (category === "named_item" && !hasHint) return "not_shown";
  if (category === "job_field_core" && !fieldsMatch) return "not_shown";
  return "needs_input";
}

/*
  resumeSent is the text the AI actually saw (with "[hidden]" if the user chose
  Hide), so a quoted line is checked against exactly that text.
  - shown + real line      → Shown, with the line word for word
  - related + real line    → Needs your input, line kept as a suggestion only
  - gap                    → status from the category (gapStatus)
  - related + real line    → also goes through gapStatus (the line counts as a hint)
  - named_item hint_line   → kept only if it is a real resume line
  - invented line          → status from the category, line dropped
  - missing answer         → Not shown
*/
// The field note shows only when the fields don't match AND the profile is
// clear. Freshers / unclear profiles never get it (Dev's rule).
export function toFit(profile: MatchAnswer["profile"]): Fit {
  return {
    currentRole: profile.current_role.trim(),
    profileClear: profile.profile_clear,
    resumeField: profile.resume_field.trim(),
    jobField: profile.job_field.trim(),
    fieldsMatch: profile.fields_match,
    showFieldNote: profile.profile_clear && !profile.fields_match,
  };
}

/*
  Roles for the S5 question "Which role should this go under?" (Dev, point A).
  Every word on a button must be in the resume: each of title, company and
  dates must appear in the resume exactly (spaces don't matter). A role that
  fails is dropped. The button shows "Company (dates)", or the title when there
  is no company. Max 8, no repeats.
*/
export function guardRoles(resumeSent: string, roles: MatchAnswer["roles"]): { roles: Place[]; rejected: number } {
  const flat = resumeSent.replace(/\s+/g, " ");
  const inResume = (text: string) => !text || flat.includes(text);
  const places: Place[] = [];
  let rejected = 0;
  for (const r of roles) {
    const title = cleanLine(r.title);
    const company = cleanLine(r.company);
    const dates = cleanLine(r.dates);
    if ((!title && !company) || !inResume(title) || !inResume(company) || !inResume(dates)) {
      rejected++;
      continue;
    }
    const name = company || title;
    const label = dates ? `${name} (${dates})` : name;
    if (!places.some((p) => p.label === label) && places.length < 8) places.push({ label, parts: [title, company, dates].filter(Boolean) });
  }
  return { roles: places, rejected };
}

/*
  Projects (Dev D2): when the resume has no role, the user picks the project a
  new line goes under. The name must be real resume text. Max 8, no repeats.
*/
export function guardProjects(resumeSent: string, projects: MatchAnswer["projects"]): { places: Place[]; rejected: number } {
  const flat = resumeSent.replace(/\s+/g, " ");
  const places: Place[] = [];
  let rejected = 0;
  for (const p of projects) {
    const name = cleanLine(p.name);
    if (!name || !flat.includes(name)) {
      rejected++;
      continue;
    }
    if (!places.some((x) => x.label === name) && places.length < 8) places.push({ label: name, parts: [name] });
  }
  return { places, rejected };
}

export function guardMatches(
  resumeSent: string,
  requirements: Requirement[],
  answer: MatchAnswer,
): { cards: Card[]; rejections: Rejections } {
  const rejections: Rejections = { resume_line_rejected: 0, match_missing: 0, hint_line_rejected: 0 };
  const byId = new Map<string, MatchAnswer["matches"][number]>();
  for (const m of answer.matches) if (!byId.has(m.requirement_id)) byId.set(m.requirement_id, m);

  const facts = { profileClear: answer.profile.profile_clear, fieldsMatch: answer.profile.fields_match };

  const cards = requirements.map((req): Card => {
    const match = byId.get(req.id);
    if (!match) {
      rejections.match_missing++;
      return { ...req, status: "not_shown", gapCategory: null, hintLine: null, resumeLine: null, suggestion: null };
    }

    // A hint (named items only) must be a real resume line. No real line → no hint.
    const category = match.gap_category;
    let hintLine: string | null = null;
    if (category === "named_item" && match.hint_line.trim()) {
      if (isWholeResumeLine(resumeSent, match.hint_line)) hintLine = cleanLine(match.hint_line);
      else rejections.hint_line_rejected++;
    }

    const gapCard = (extraHint: string | null): Card => ({
      ...req,
      status: gapStatus(category, { ...facts, hasHint: !!(hintLine ?? extraHint) }),
      gapCategory: category,
      hintLine,
      resumeLine: null,
      suggestion: extraHint,
    });
    if (match.status === "gap") return gapCard(null);

    // shown / related: the line must really be in the resume.
    if (!isWholeResumeLine(resumeSent, match.resume_line)) {
      rejections.resume_line_rejected++;
      return gapCard(null);
    }
    const line = cleanLine(match.resume_line);
    return match.status === "shown"
      ? { ...req, status: "shown", gapCategory: null, hintLine: null, resumeLine: line, suggestion: null }
      : // related: the real line is kept as a suggestion (data only) and counts as a hint.
        gapCard(line);
  });

  return { cards, rejections };
}
