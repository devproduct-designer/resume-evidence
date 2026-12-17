import type { MatchAnswer, RequirementsAnswer } from "./schemas";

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
  - match-few-shown: only 2 of 12 shown, less than 1/4 (JPG 4c "may not be a close fit")
*/
const R = REQUIREMENTS_GOOD.requirements;
export const REQUIREMENTS_ALL_SHOWN: RequirementsAnswer = {
  requirements: [R[0], R[1], R[2], R[6], R[7], R[8]],
  blockers: [],
};
export const MATCH_ALL_SHOWN: MatchAnswer = {
  profile: MATCH_GOOD.profile,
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
  matches: MATCH_GOOD.matches.map((m) =>
    // Forecasting and automation scripts: core work of the job's field → Not shown (code rule).
    m.requirement_id === "r5" || m.requirement_id === "r6" ? { ...m, gap_category: "job_field_core" as const } : m,
  ),
};

// Only r1 and r2 keep their line; every other line becomes a gap.
export const MATCH_FEW_SHOWN: MatchAnswer = {
  profile: MATCH_GOOD.profile,
  matches: MATCH_GOOD.matches.map((m) =>
    m.requirement_id === "r1" || m.requirement_id === "r2" ? m : { ...m, status: "gap" as const, resume_line: "" },
  ),
};

// Extra saved answers by name, for each stage. "invented" and "all-shown" apply to both.
export const REQUIREMENTS_SCENARIOS: Record<string, RequirementsAnswer> = {
  invented: REQUIREMENTS_INVENTED,
  "all-shown": REQUIREMENTS_ALL_SHOWN,
  "no-blockers": REQUIREMENTS_NO_BLOCKERS,
};
export const MATCH_SCENARIOS: Record<string, MatchAnswer> = {
  invented: MATCH_INVENTED,
  "all-shown": MATCH_ALL_SHOWN,
  "other-field": MATCH_OTHER_FIELD,
  "few-shown": MATCH_FEW_SHOWN,
};
