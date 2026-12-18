import { needsMore, saysNotDone } from "./answerCheck";
import { fallbackQuestions } from "./gapQuestions";
import { cleanLine, findJobPostSpan } from "./guard";
import { MAX_REQUIREMENTS, type DraftAnswer, type DraftRequest, type GapQuestionsAnswer, type MatchAnswer, type RequirementsAnswer } from "./schemas";

/*
  SAVED AI ANSWERS for mock mode. Tests and the "Try a sample" flow use these,
  so they never call the real API or spend money. They are written the way the
  AI answers (before the guard), and they quote the sample job post and resume
  from components/s1Copy.ts.
*/

const LOCATION = "Operations Analyst — Supply & Inventory (On-site, Berlin) [Sample]";

export const REQUIREMENTS_GOOD: RequirementsAnswer = {
  requirements: [
    { requirement: "Excel pivot tables & VLOOKUP", job_post_line: "Must-have: Excel pivot tables & VLOOKUP for inventory tracking", must_have: true },
    { requirement: "Daily vendor follow-ups", job_post_line: "Must-have: Daily vendor follow-ups for transport delays", must_have: true },
    { requirement: "SQL queries", job_post_line: "SQL queries for reporting daily stockouts", must_have: false },
    { requirement: "Tableau dashboards", job_post_line: "Tableau dashboards for weekly ops reviews", must_have: false },
    { requirement: "Forecasting weekly demand", job_post_line: "Forecasting weekly demand across warehouses", must_have: false },
    { requirement: "Process automation scripts", job_post_line: "Process automation scripts for repetitive sheets", must_have: false },
    { requirement: "Managing small ops shifts", job_post_line: "Managing small ops shifts and daily handovers", must_have: false },
    { requirement: "Cross-team coordination", job_post_line: "Cross-team coordination with warehouse leads & finance", must_have: false },
    { requirement: "SOP documentation", job_post_line: "SOP documentation for returns & damaged goods", must_have: false },
    { requirement: "Weekly KPI reporting", job_post_line: "Weekly KPI reporting to operations manager", must_have: false },
    { requirement: "SAP ERP warehouse module", job_post_line: "SAP ERP warehouse module", must_have: false },
    { requirement: "German language (B1)", job_post_line: "German language (B1)", must_have: false },
  ],
  blockers: [{ kind: "location", job_post_line: LOCATION, detail: "On-site, Berlin" }],
};

// The AI makes mistakes: an invented line, a guessed must-have.
// The guard must drop / fix them (used to test the guard in the real UI).
export const REQUIREMENTS_INVENTED: RequirementsAnswer = {
  requirements: [
    ...REQUIREMENTS_GOOD.requirements.slice(0, 3),
    { requirement: "Tableau dashboards", job_post_line: "Tableau dashboards for weekly ops reviews", must_have: true }, // guessed must-have
    { requirement: "5+ years experience", job_post_line: "5+ years of supply chain experience", must_have: true }, // not in the job post
    ...REQUIREMENTS_GOOD.requirements.slice(4),
  ],
  blockers: REQUIREMENTS_GOOD.blockers,
};

// Requirement ids are given by our code in order: r1 = the first item above.
export const MATCH_GOOD: MatchAnswer = {
  profile: {
    current_role: "Operations Executive",
    profile_clear: true,
    resume_field: "warehouse operations",
    job_field: "supply chain operations",
    fields_match: true,
  },
  roles: [{ title: "Operations Executive", company: "Northstar Retail", dates: "2022–Present" }],
  projects: [],
  matches: [
    { requirement_id: "r1", status: "shown", resume_line: "Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional warehouses.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r2", status: "shown", resume_line: "Followed up with 12 transport vendors daily to track late deliveries.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r3", status: "shown", resume_line: "Wrote SQL queries to pull daily order delays and stockout reports from warehouse tables.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r4", status: "gap", resume_line: "", gap_category: "named_item", hint_line: "" },
    { requirement_id: "r5", status: "gap", resume_line: "", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r6", status: "gap", resume_line: "", gap_category: "named_item", hint_line: "" },
    { requirement_id: "r7", status: "related", resume_line: "Scheduled shifts and daily handovers for 5 warehouse associates.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r8", status: "shown", resume_line: "Worked with 4 warehouse leads and finance to reconcile monthly stock counts.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r9", status: "shown", resume_line: "Documented standard steps for return pickups and damaged-goods logging.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r10", status: "related", resume_line: "Sent weekly on-time delivery and backlog summaries to the operations manager.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r11", status: "gap", resume_line: "", gap_category: "named_item", hint_line: "" },
    { requirement_id: "r12", status: "gap", resume_line: "", gap_category: "named_item", hint_line: "" },
  ],
};

// One invented resume line (r4) and one missing answer (r12): both become Not shown.
export const MATCH_INVENTED: MatchAnswer = {
  profile: MATCH_GOOD.profile,
  roles: MATCH_GOOD.roles,
  projects: [],
  matches: [
    ...MATCH_GOOD.matches.slice(0, 3),
    { requirement_id: "r4", status: "shown", resume_line: "Built Tableau dashboards for weekly ops reviews.", gap_category: "named_item", hint_line: "" },
    ...MATCH_GOOD.matches.slice(4, 11),
  ],
};

/*
  S4 TEST STATES (mock mode only, ?mock=… in the address):
  - all-shown: 6 requirements the sample resume really shows, no blocker (JPG 4b)
  - no-blockers: the normal answer without the location flag
  - match-other-field: the resume is for a different field (field note shows)
  - match-few-shown: only 2 of 12 shown, 1/4 or less (JPG 4c "may not be a close fit")
*/
const R = REQUIREMENTS_GOOD.requirements;
export const REQUIREMENTS_ALL_SHOWN: RequirementsAnswer = {
  requirements: [R[0], R[1], R[2], R[6], R[7], R[8]],
  blockers: [],
};
export const MATCH_ALL_SHOWN: MatchAnswer = {
  profile: MATCH_GOOD.profile,
  roles: MATCH_GOOD.roles,
  projects: [],
  matches: [
    { requirement_id: "r1", status: "shown", resume_line: "Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional warehouses.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r2", status: "shown", resume_line: "Followed up with 12 transport vendors daily to track late deliveries.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r3", status: "shown", resume_line: "Wrote SQL queries to pull daily order delays and stockout reports from warehouse tables.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r4", status: "shown", resume_line: "Scheduled shifts and daily handovers for 5 warehouse associates.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r5", status: "shown", resume_line: "Worked with 4 warehouse leads and finance to reconcile monthly stock counts.", gap_category: "profile_normal", hint_line: "" },
    { requirement_id: "r6", status: "shown", resume_line: "Documented standard steps for return pickups and damaged-goods logging.", gap_category: "profile_normal", hint_line: "" },
  ],
};
export const REQUIREMENTS_NO_BLOCKERS: RequirementsAnswer = { ...REQUIREMENTS_GOOD, blockers: [] };
export const MATCH_OTHER_FIELD: MatchAnswer = {
  profile: { ...MATCH_GOOD.profile, resume_field: "warehouse operations", job_field: "data analytics", fields_match: false },
  roles: MATCH_GOOD.roles,
  projects: [],
  matches: MATCH_GOOD.matches.map((m) =>
    // Forecasting and automation scripts: core work of the job's field → Not shown (code rule).
    m.requirement_id === "r5" || m.requirement_id === "r6" ? { ...m, gap_category: "job_field_core" as const } : m,
  ),
};

// Only r1 and r2 keep their line; every other line becomes a gap.
export const MATCH_FEW_SHOWN: MatchAnswer = {
  profile: MATCH_GOOD.profile,
  roles: MATCH_GOOD.roles,
  projects: [],
  matches: MATCH_GOOD.matches.map((m) =>
    m.requirement_id === "r1" || m.requirement_id === "r2" ? m : { ...m, status: "gap" as const, resume_line: "" },
  ),
};

/*
  Mock mode with a job post that is NOT the sample.
  The saved answers above quote the sample job post. For any other job post the
  guard would drop every line, and the check would end on an error screen.
  So the mock uses THIS job post's own lines instead: its list items (or, with
  no list, its lines of 3+ words). Nothing is invented: every requirement is a
  real line of the job post, and the guard still checks each one.
  Mock mode only. The live AI never uses this.
*/
const LIST_ITEM = /^\s*([-*•·▪–]|\d+[.)])\s+/;
const LABEL = /^[A-Za-z][A-Za-z &/-]{0,24}:\s+/; // "Must have: …" → the text after the label

export function mockRequirementsFor(jobPost: string, saved: RequirementsAnswer): RequirementsAnswer {
  const quoted = [...saved.requirements, ...saved.blockers].map((r) => r.job_post_line);
  if (quoted.some((line) => findJobPostSpan(jobPost, line) !== -1)) return saved; // the sample: keep the saved answer

  const lines = jobPost.split(/\r?\n/);
  const listItems = lines.filter((line) => LIST_ITEM.test(line));
  const picked = (listItems.length > 0 ? listItems : lines)
    .map(cleanLine)
    .filter((line) => line.split(" ").length >= 3 && !line.endsWith(":"));
  return {
    requirements: picked.slice(0, MAX_REQUIREMENTS).map((line) => ({
      requirement: shortName(line.replace(LABEL, "")),
      job_post_line: line,
      must_have: false, // the code decides must-have from the job post anyway
    })),
    blockers: [],
  };
}

// Stage 2, same idea: the saved matches are for the sample's requirements.
// For other requirements, never pair them with unrelated sample lines:
// every card becomes a gap the person answers in the chat.
export function mockMatchesFor(requirements: { id: string; requirement: string }[], saved: MatchAnswer): MatchAnswer {
  const sampleNames = new Set(REQUIREMENTS_GOOD.requirements.map((r) => r.requirement));
  if (requirements.every((r) => sampleNames.has(r.requirement))) return saved;
  return {
    ...saved,
    matches: requirements.map((r) => ({ requirement_id: r.id, status: "gap" as const, resume_line: "", gap_category: "other" as const, hint_line: "" })),
  };
}

// The card title: the line itself, cut at a word if it's long. Only the job post's own words.
function shortName(text: string): string {
  if (text.length <= 48) return text;
  return text.slice(0, 48).replace(/\s+\S*$/, "") + "…";
}

// Extra saved answers by name, for each stage. "invented" and "all-shown" apply to both.
export const REQUIREMENTS_SCENARIOS: Record<string, RequirementsAnswer> = {
  invented: REQUIREMENTS_INVENTED,
  "all-shown": REQUIREMENTS_ALL_SHOWN,
  "no-blockers": REQUIREMENTS_NO_BLOCKERS,
};
/*
  Two roles (S5 "Which role should this go under?"). The second role is NOT in
  the sample resume, so the guard keeps it only if you paste a resume that has
  the line "Inventory Assistant, Metro Mart (2020–2022)". With the plain sample,
  only one role is left and the question is skipped.
*/
export const MATCH_TWO_ROLES: MatchAnswer = {
  ...MATCH_GOOD,
  roles: [...MATCH_GOOD.roles, { title: "Inventory Assistant", company: "Metro Mart", dates: "2020–2022" }],
};

/*
  A fresher (Dev D2): no work role, two projects. New lines go under a project
  the user picks, or in Skills. The guard keeps the projects only if the pasted
  resume has them, so paste FRESHER_RESUME (below) to try it.
*/
export const FRESHER_RESUME = `AARAV MEHTA
Pune, India · +91 90000 00000 · aarav.mehta@sample-mail.com

EDUCATION
B.Com, Pune University (2021–2024)

PROJECTS
Inventory Tracker for College Canteen
• Built an Excel tracker with pivot tables and VLOOKUP for daily stock.
• Wrote SQL queries to list items running low.
Delivery Delay Study
• Followed up with 6 local vendors daily to note late deliveries.

SKILLS
Excel, SQL, Google Sheets`;

export const MATCH_FRESHER: MatchAnswer = {
  ...MATCH_GOOD,
  profile: { current_role: "", profile_clear: false, resume_field: "", job_field: "supply chain operations", fields_match: true },
  roles: [],
  projects: [{ name: "Inventory Tracker for College Canteen" }, { name: "Delivery Delay Study" }],
  matches: MATCH_GOOD.matches.map((m) =>
    m.status === "shown" || m.status === "related" ? { ...m, status: "gap" as const, resume_line: "" } : m,
  ).map((m) =>
    m.requirement_id === "r1"
      ? { ...m, status: "shown" as const, resume_line: "Built an Excel tracker with pivot tables and VLOOKUP for daily stock." }
      : m,
  ),
};

export const MATCH_SCENARIOS: Record<string, MatchAnswer> = {
  invented: MATCH_INVENTED,
  "all-shown": MATCH_ALL_SHOWN,
  "other-field": MATCH_OTHER_FIELD,
  "few-shown": MATCH_FEW_SHOWN,
  "two-roles": MATCH_TWO_ROLES,
  fresher: MATCH_FRESHER,
};

// ---------- S5 gap loop (mock mode) ----------

// Questions for the sample gaps, in the words of the Figma JPGs (4a, 5b, 5c). Others get the fixed questions.
const SAMPLE_QUESTIONS: { match: RegExp; answer: GapQuestionsAnswer }[] = [
  {
    match: /tableau/i,
    answer: {
      question: "The job post asks for Tableau dashboards. Have you worked with Tableau?",
      follow_ups: ["What did you use Tableau for — updating an existing board or building one?"],
      similar_question: "What did you do that was similar to Tableau dashboards?",
    },
  },
  {
    match: /forecast/i,
    answer: {
      question: "Have you helped estimate weekly stock or order demand?",
      follow_ups: [
        "How did you work out weekly quantities, and who used those numbers?",
        "Did you adjust those numbers yourself or review them together?",
      ],
      similar_question: "What did you do that was similar to forecasting weekly demand?",
    },
  },
  {
    match: /automation/i,
    answer: {
      question: "Have you written scripts or macros to automate repetitive sheets?",
      follow_ups: ["What did the script or macro do, and how often did it run?"],
      similar_question: "What did you do that was similar to automation scripts?",
    },
  },
];

export function mockQuestions(requirement: string): GapQuestionsAnswer {
  const saved = SAMPLE_QUESTIONS.find((q) => q.match.test(requirement));
  if (saved) return saved.answer;
  const fixed = fallbackQuestions(requirement);
  return { question: fixed.question, follow_ups: [...fixed.followUps, "How often did you do it?"], similar_question: fixed.similarQuestion };
}

/*
  The mock "drafter": the user's answers, cleaned up (no translation, no new words).
  "I updated a board" + "shared it on Monday" → "Updated a board and shared it on Monday."
*/
export function echoAnswer(answers: string[]): string {
  const parts = answers
    .map((a) =>
      a
        .replace(/\s+/g, " ")
        .trim()
        .replace(/[.!]+$/, "")
        // Like a real draft: no greeting in front ("Hey, I checked…" → "checked…")
        .replace(/^(hey+|hii*|hello|ok(ay)?|so|well)\b[,!.\s]*/i, "")
        // Like a real draft: no "I" / "me", and "my" becomes "the" (the guard blocks them).
        .replace(/\bi\s+/gi, "")
        .replace(/\s*\bme\b/gi, "")
        .replace(/\bmy\b/gi, "the"),
    )
    .filter(Boolean)
    .map((a, i) => (i === 0 ? a[0].toUpperCase() + a.slice(1) : a[0].toLowerCase() + a.slice(1)));
  return parts.length ? `${parts.join(" and ")}.` : "";
}

export function mockDraft(req: DraftRequest, { inflate }: { inflate: boolean }): DraftAnswer {
  const answers = req.qa.map((x) => x.answer);
  const kind = req.path === "similar" ? "similar" : req.path === "other" && saysNotDone(answers) ? "none" : "same";
  if (kind === "none") return { line: "", left_out: [], kind };
  // Like the live prompt: "If the answer says nothing usable, return an empty line."
  if (needsMore(req.path, answers)) return { line: "", left_out: [], kind };
  const line = echoAnswer(answers);
  return {
    // draft-inflated: the first draft invents a level and a number, so the guard must catch it.
    line: inflate && line ? `Led a team of 12 and ${line[0].toLowerCase()}${line.slice(1)}` : line,
    left_out: [],
    kind,
  };
}
