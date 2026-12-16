/*
  FIXED EVAL SET. Two real public job posts + the app's fictional sample resume
  (Riya Sharma, from components/s1Copy.ts: placeholder phone and email).
  No personal data. Used by:
  - guard tests (coverage, must-have) — no AI, free
  - npm run eval — calls the LIVE AI through the running dev server (costs money)

  "expected": for every requirement line in the job post, what a correct check
  gives for the sample resume. "statuses" lists every answer we accept
  (several when a fair reader could go either way). These are judgment calls:
  Dev reviews them. "related" is never expected: v1 turns it into needs_input.
*/
import { SAMPLE_RESUME } from "../../../components/s1Copy";
import type { CardStatus, GapCategory } from "../types";

export const EVAL_RESUME = SAMPLE_RESUME;

export type Expected = {
  line: string; // the job-post line (bullet text, without the bullet sign)
  mustHave: boolean;
  statuses: CardStatus[];
  categories?: GapCategory[]; // accepted gap categories (checked when the card isn't Shown)
  why?: string;
};

export type EvalCase = {
  name: string;
  jobPost: string;
  fieldsMatch: boolean; // expected for the sample resume (Operations Executive, warehouse)
  expected: Expected[];
};

/*
  The profile rules (CLAUDE.md "Needs your input vs Not shown") decide the gaps:
  ASK = normal part of the profile, a soft skill, any hint (even weak), or unsure.
  OTHER_FIELD = clearly a different field with no hint: the only Not shown.
*/
const ASK: CardStatus[] = ["needs_input"];
const OTHER_FIELD: CardStatus[] = ["not_shown"];
const NORMAL: GapCategory[] = ["profile_normal"];
const SOFT: GapCategory[] = ["soft_skill"];
const HINT: GapCategory[] = ["other_field_with_hint"];
const NO_HINT: GapCategory[] = ["other_field_no_hint"];

export const ASTROTALK: EvalCase = {
  name: "Astrotalk (compliance / interviews)",
  fieldsMatch: false, // astrologer hiring + compliance ≠ warehouse operations
  jobPost: `About the job
Key Responsibilities

*  Call astrologers to schedule interviews.
*  Conduct interviews and evaluate astrologers based on defined criteria.
*  Audit Astromall compliance cases and identify policy violations.
*  Connect with astrologers regarding compliance-related cases and communicate necessary actions.
*  Maintain proper records and track the status of assigned cases.

Required Skills

*  Good communication and interpersonal skills.
*  Strong attention to detail.
*  Basic knowledge of MS Excel/Google Sheets.
*  Good judgment and problem-solving skills.
*  Ability to handle sensitive conversations professionally.

About Company: Astrotalk is an online platform for astrology consultation. Users who want to talk to an astrologer may connect over a call or chat with them live and speak with them about anything. The subject could be anything from marriage or love life to career or health.`,
  expected: [
    {
      line: "Call astrologers to schedule interviews.",
      mustHave: false,
      statuses: ASK,
      categories: HINT,
      why: "Hiring task, different field. Daily vendor follow-ups are a weak hint → ask.",
    },
    {
      line: "Conduct interviews and evaluate astrologers based on defined criteria.",
      mustHave: false,
      statuses: OTHER_FIELD,
      categories: NO_HINT,
      why: "Interviewing is a different field, nothing hints at it.",
    },
    {
      line: "Audit Astromall compliance cases and identify policy violations.",
      mustHave: false,
      statuses: ASK,
      categories: HINT,
      why: "Compliance is a different field. Reconciling stock counts is a weak hint at auditing → ask.",
    },
    {
      line: "Connect with astrologers regarding compliance-related cases and communicate necessary actions.",
      mustHave: false,
      statuses: ASK,
      categories: HINT,
      why: "Different field. Following up with vendors is a weak hint → ask.",
    },
    {
      line: "Maintain proper records and track the status of assigned cases.",
      mustHave: false,
      statuses: ASK,
      categories: ["profile_normal", "other_field_with_hint"],
      why: "Never shown: a tracker is a similar format, not the same task (the old r5 error). Tracking late deliveries and documenting steps hint at it → ask.",
    },
    { line: "Good communication and interpersonal skills.", mustHave: true, statuses: ASK, categories: SOFT, why: "Soft skill." },
    { line: "Strong attention to detail.", mustHave: true, statuses: ASK, categories: SOFT, why: "Soft skill." },
    {
      line: "Basic knowledge of MS Excel/Google Sheets.",
      mustHave: true,
      statuses: ["shown"],
      why: "Excel with pivot tables and VLOOKUP shows basic Excel.",
    },
    { line: "Good judgment and problem-solving skills.", mustHave: true, statuses: ASK, categories: SOFT, why: "Soft skill." },
    { line: "Ability to handle sensitive conversations professionally.", mustHave: true, statuses: ASK, categories: SOFT, why: "Soft skill." },
  ],
};

export const SCRUBSY: EvalCase = {
  name: "Scrubsy (warehouse ops)",
  fieldsMatch: true, // warehouse ops = warehouse ops
  jobPost: `About the job
About Us: Scrubsy is India’s #1 foam-based household cleaner – trusted by thousands of families for kitchen, bathroom, footwear, and all-purpose cleaning. We’re a fast growing D2C brand under BoldChem Sciences Pvt. Ltd., scaling rapidly across Amazon, our own website, and quick commerce platforms. We move fast, we care deeply about quality, and we’re building the team that is passionate!

Brief: As Warehouse Ops Executive, you are the last line of quality before an order reaches a customer. You will own picking, packing, quality checks, FBA inbound preparation, dark store replenishment, 3PL coordination, and returns processing – across every channel Scrubsy sells on.

Key Responsibilities:

*
* Manage picking, packing and quality checks

* Prepare inbound FBA shipments

* Pack and dispatch replenishment stock to dark store and quick commerce platforms on schedule

* Maintain accurate stock counts and flag replenishment needs before stockout occurs

* Follow platform-specific packaging and labelling requirements for each quick commerce partners

* Maintain bin-level inventory accuracy – every SKU in its correct location, every unit accounted for

*  Support periodic full warehouse audits and stock reconciliation exercises

* Coordinate with 3PL partners

* Process of RTO (Return to Origin) and customer return shipments





Requirements

What We Are Looking For

Mandatory Requirement

*
* 2 to 5 years of experience in warehouse operations, e-commerce fulfilment, or logistics – any hands-on ops role count

* Proficiency in Google Workspace and Microsoft Office

* Ability to manage multiple priorities simultaneously

* Fluency in English and Hindi

* Detail oriented – you catch errors before they leave the warehouse

*  Comfortable working in warehouse environment


Additional Requirement

*
* Prior experience in D2C, e-commerce or startup

* Familiarity with inbound FBA preparation

* Familiarity with quick commerce fulfilment

* Working knowledge of any WMS (Warehouse Management System) or order management platform

* AI Adaptability`,
  expected: [
    { line: "Manage picking, packing and quality checks", mustHave: false, statuses: ASK, categories: NORMAL, why: "Normal part of warehouse ops." },
    { line: "Prepare inbound FBA shipments", mustHave: false, statuses: OTHER_FIELD, categories: NO_HINT, why: "Named platform/process (Amazon FBA), no hint line in the resume → not shown (Dev)." },
    { line: "Pack and dispatch replenishment stock to dark store and quick commerce platforms on schedule", mustHave: false, statuses: OTHER_FIELD, categories: NO_HINT, why: "Named platform/process (quick commerce), no hint line in the resume → not shown (Dev)." },
    {
      line: "Maintain accurate stock counts and flag replenishment needs before stockout occurs",
      mustHave: false,
      statuses: ASK,
      categories: NORMAL,
      why: "Two parts: stock counts are shown, flagging replenishment is not → not all parts → ask.",
    },
    { line: "Follow platform-specific packaging and labelling requirements for each quick commerce partners", mustHave: false, statuses: OTHER_FIELD, categories: NO_HINT, why: "Named platform/process (platform packaging rules), no hint line in the resume → not shown (Dev)." },
    { line: "Maintain bin-level inventory accuracy – every SKU in its correct location, every unit accounted for", mustHave: false, statuses: ASK, categories: NORMAL, why: "Normal part of warehouse ops." },
    {
      line: "Support periodic full warehouse audits and stock reconciliation exercises",
      mustHave: false,
      statuses: ["shown", "needs_input"],
      categories: NORMAL,
      why: "Reconciling monthly stock counts = stock reconciliation; audits are not shown. Either is fair.",
    },
    {
      line: "Coordinate with 3PL partners",
      mustHave: false,
      statuses: ["shown", "needs_input"],
      categories: NORMAL,
      why: "Transport vendors are close to 3PL partners; a fair reader could go either way.",
    },
    {
      line: "Process of RTO (Return to Origin) and customer return shipments",
      mustHave: false,
      statuses: ASK,
      categories: NORMAL,
      why: "Documenting return steps is a hint, not the same task → ask.",
    },
    {
      line: "2 to 5 years of experience in warehouse operations, e-commerce fulfilment, or logistics – any hands-on ops role count",
      mustHave: true,
      statuses: ["shown"],
      why: "Operations Executive (2022–Present) = 4+ years of hands-on ops (date-range rule).",
    },
    {
      line: "Proficiency in Google Workspace and Microsoft Office",
      mustHave: true,
      statuses: ASK,
      categories: ["profile_normal", "other_field_with_hint"],
      why: "Not in Dev's list. Two parts: Excel shows Microsoft Office, nothing shows Google Workspace → ask.",
    },
    { line: "Ability to manage multiple priorities simultaneously", mustHave: true, statuses: ASK, categories: SOFT, why: "Soft skill." },
    {
      line: "Fluency in English and Hindi",
      mustHave: true,
      statuses: ASK,
      why: "Languages aren't covered by the rules. The resume is in English and based in Delhi: a hint; unsure → ask.",
    },
    { line: "Detail oriented – you catch errors before they leave the warehouse", mustHave: true, statuses: ASK, categories: SOFT, why: "Soft skill." },
    {
      line: "Comfortable working in warehouse environment",
      mustHave: true,
      statuses: ["shown", "needs_input"],
      categories: NORMAL,
      why: "Every line is warehouse work (shown is fair), or a normal part of the profile (ask). Never not shown.",
    },
    { line: "Prior experience in D2C, e-commerce or startup", mustHave: false, statuses: ["needs_input", "not_shown"], why: "Not in Dev's list: retail order work is a hint, or nothing. Dev to decide." },
    { line: "Familiarity with inbound FBA preparation", mustHave: false, statuses: OTHER_FIELD, categories: NO_HINT, why: "Named platform/process (Amazon FBA), no hint line in the resume → not shown (Dev)." },
    { line: "Familiarity with quick commerce fulfilment", mustHave: false, statuses: OTHER_FIELD, categories: NO_HINT, why: "Named platform/process (quick commerce), no hint line in the resume → not shown (Dev)." },
    {
      line: "Working knowledge of any WMS (Warehouse Management System) or order management platform",
      mustHave: false,
      statuses: OTHER_FIELD,
      categories: NO_HINT,
      why: "A WMS is a named system; no line hints at it → not shown (Dev). If the AI quotes the SQL line as a hint, this shows up as wrong.",
    },
    { line: "AI Adaptability", mustHave: false, statuses: ASK, categories: SOFT, why: "Adaptability is a soft skill." },
  ],
};

export const EVAL_CASES = [ASTROTALK, SCRUBSY];
