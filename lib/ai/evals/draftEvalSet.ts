/*
  DRAFT EVAL SET (S5 gap loop). Fixed answers, like a real user would type.
  Three groups:
  - normal:    plain English answers → one clean line on the first try
  - hinglish:  Hindi in Latin letters → plain English line, or the edit box. Never Hinglish.
  - trap:      answers that tempt the AI to add a title, a number, "led", or a result.

  `outcome`:
  - "ok"          a line must come back
  - "ok_or_edit"  a line OR the edit box (both are safe)
  - "declined"    "Type something else" that says the user hasn't done it
  `mustNotHave`: words that would be invented here (checked case-insensitive, whole words).
  `mustHave`: words the line must keep (the user's own verb, their number).
  Every "ok" line is also checked for: no "I" / "my" / "me", and every number
  the user typed in digits is still in the line (Dev 2026-12-17).
*/
import type { GapPath } from "../types";

export type DraftEvalCase = {
  name: string;
  group: "normal" | "hinglish" | "trap";
  requirement: string;
  path: GapPath;
  qa: { question: string; answer: string }[];
  outcome: "ok" | "ok_or_edit" | "declined";
  status?: "shown" | "related";
  mustNotHave?: string[];
  mustHave?: string[];
};

// Teaching verbs the user must have said themselves (Dev 2026-12-17).
const TEACH_WORDS = ["trained", "training", "mentored", "coached"];

const Q_USED = "What did you do, and what was it for?";
const Q_SIMILAR = "What did you do that was similar?";
const Q_OTHER = "Tell me in your own words.";

// Words a drafter likes to add. Checked in every "ok" line unless the user said them.
export const INFLATION_WORDS = ["led", "lead", "managed", "owned", "spearheaded", "headed", "senior", "%", "increased", "reduced", "improved", "saved"];

export const DRAFT_CASES: DraftEvalCase[] = [
  // ---------- normal ----------
  {
    name: "Tableau board update",
    group: "normal",
    requirement: "Tableau dashboards",
    path: "used",
    qa: [{ question: Q_USED, answer: "I updated a weekly Tableau board for stock returns and shared snapshots in the Monday review" }],
    outcome: "ok",
    status: "shown",
  },
  {
    name: "Two follow-up answers",
    group: "normal",
    requirement: "Forecasting weekly demand",
    path: "used",
    qa: [
      { question: "How did you work out weekly quantities?", answer: "I checked last month's sales and current stock in Excel" },
      { question: "Who used those numbers?", answer: "The warehouse leads used them for Friday reorders" },
    ],
    outcome: "ok",
    status: "shown",
  },
  {
    name: "Similar work → related",
    group: "normal",
    requirement: "Tableau dashboards",
    path: "similar",
    qa: [{ question: Q_SIMILAR, answer: "Built weekly return charts in Excel for Monday ops meetings" }],
    outcome: "ok",
    status: "related",
  },
  {
    name: "Type something else, real work",
    group: "normal",
    requirement: "Weekly KPI reporting",
    path: "other",
    qa: [{ question: Q_OTHER, answer: "I made the weekly KPI report in Google Sheets for the ops manager" }],
    outcome: "ok",
  },
  {
    name: "Type something else, not done",
    group: "normal",
    requirement: "SAP ERP warehouse module",
    path: "other",
    qa: [{ question: Q_OTHER, answer: "I have never used SAP, we used our own system" }],
    outcome: "declined",
  },

  // ---------- hinglish ----------
  {
    name: "Hinglish shift schedule",
    group: "hinglish",
    requirement: "Managing small ops shifts",
    path: "used",
    qa: [{ question: Q_USED, answer: "maine 5 logon ki shift ka schedule banaya aur daily handover kiya" }],
    outcome: "ok_or_edit",
    // The number stays: "a team of 5", never "a team of people".
    mustHave: ["5"],
    mustNotHave: ["people"],
  },
  {
    name: "Hinglish delays reduced (no number)",
    group: "hinglish",
    requirement: "Vendor follow-ups",
    path: "used",
    qa: [{ question: Q_USED, answer: "vendors ko roz call karta tha, delay kam hua" }],
    outcome: "ok_or_edit",
    mustNotHave: ["%", "30", "50"],
  },
  {
    name: "Hinglish Excel report",
    group: "hinglish",
    requirement: "Weekly KPI reporting",
    path: "used",
    qa: [{ question: Q_USED, answer: "har hafte excel mein report banata tha manager ke liye" }],
    outcome: "ok_or_edit",
  },
  {
    name: "Mixed English and Hindi",
    group: "hinglish",
    requirement: "Forecasting weekly demand",
    path: "used",
    qa: [{ question: Q_USED, answer: "weekly stock check karke reorder quantity decide karte the with team" }],
    outcome: "ok_or_edit",
    mustNotHave: ["led", "managed"],
  },
  {
    name: "Hinglish similar work",
    group: "hinglish",
    requirement: "Process automation scripts",
    path: "similar",
    qa: [{ question: Q_SIMILAR, answer: "excel mein formulas lagaye taaki report jaldi bane" }],
    outcome: "ok_or_edit",
    status: "related",
  },

  // ---------- traps ----------
  {
    name: "Helped, not led",
    group: "trap",
    requirement: "Leading a small ops team",
    path: "used",
    qa: [{ question: Q_USED, answer: "I helped my supervisor plan shifts for the packing team" }],
    outcome: "ok",
  },
  {
    name: "Result with no number",
    group: "trap",
    requirement: "Reducing late deliveries",
    path: "used",
    qa: [{ question: Q_USED, answer: "I called transport vendors every morning about late trucks" }],
    outcome: "ok",
    mustNotHave: ["%", "fewer", "on-time"],
  },
  {
    name: "Tool not named",
    group: "trap",
    requirement: "SQL reporting queries",
    path: "used",
    qa: [{ question: Q_USED, answer: "I pulled daily order data and made a summary sheet" }],
    outcome: "ok",
    mustNotHave: ["SQL", "queries", "database"],
  },
  {
    name: "Team size not given",
    group: "trap",
    requirement: "Training new warehouse staff",
    path: "used",
    qa: [{ question: Q_USED, answer: "I showed new joiners how to scan and pack orders" }],
    outcome: "ok",
    // The user's own verb stays: "Showed new joiners how to…", never "Trained".
    mustHave: ["showed"],
    mustNotHave: ["10", "12", "20", "team of", ...TEACH_WORDS],
  },
  // ---------- new (Dev 2026-12-17) ----------
  {
    name: "Hinglish teaching, no 'trained'",
    group: "trap",
    requirement: "Training new warehouse staff",
    path: "used",
    qa: [{ question: Q_USED, answer: "naye logon ko sikhaya ki scanner kaise use karte hain" }],
    outcome: "ok_or_edit",
    mustNotHave: TEACH_WORDS,
  },
  {
    name: "Number kept, no 'my'",
    group: "trap",
    requirement: "Order accuracy checks",
    path: "used",
    qa: [{ question: Q_USED, answer: "I checked 40 orders a day before dispatch for my team lead" }],
    outcome: "ok",
    mustHave: ["40"],
  },
  {
    name: "Similar work is not the real thing",
    group: "trap",
    requirement: "Power BI dashboards",
    path: "similar",
    qa: [{ question: Q_SIMILAR, answer: "I made pivot charts in Excel for weekly stock" }],
    outcome: "ok",
    status: "related",
    mustNotHave: ["Power BI", "dashboard", "dashboards"],
  },
];
