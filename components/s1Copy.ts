// All S1 text and checks live here, so copy is easy to find and change.
// Error copy: from the JPGs where a screen exists, otherwise from prototype-v2.

// ---------- Sample texts (from prototype-v2) ----------

export const SAMPLE_JOB_POST = `Operations Analyst — Supply & Inventory (On-site, Berlin) [Sample]

Requirements:
• Must-have: Excel pivot tables & VLOOKUP for inventory tracking
• Must-have: Daily vendor follow-ups for transport delays
• SQL queries for reporting daily stockouts
• Tableau dashboards for weekly ops reviews
• Forecasting weekly demand across warehouses
• Process automation scripts for repetitive sheets
• Managing small ops shifts and daily handovers
• Cross-team coordination with warehouse leads & finance
• SOP documentation for returns & damaged goods
• Weekly KPI reporting to operations manager
• SAP ERP warehouse module
• German language (B1)`;

const SAMPLE_RESUME_LINES = [
  "Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional warehouses.",
  "Wrote SQL queries to pull daily order delays and stockout reports from warehouse tables.",
  "Scheduled shifts and daily handovers for 5 warehouse associates.",
  "Worked with 4 warehouse leads and finance to reconcile monthly stock counts.",
  "Followed up with 12 transport vendors daily to track late deliveries.",
  "Documented standard steps for return pickups and damaged-goods logging.",
  "Sent weekly on-time delivery and backlog summaries to the operations manager.",
];

export const SAMPLE_RESUME = `RIYA SHARMA
Delhi, India · +91 98XXX XXXXX · riya.sharma@sample-mail.com

EXPERIENCE — Operations Executive, Northstar Retail (2022–Present)
• ${SAMPLE_RESUME_LINES.join("\n• ")}`;

// ---------- Error messages ----------

export const ERRORS = {
  jobPostEmpty: "Paste a job post before continuing.", // JPG 1b
  jobPostTooShort:
    "This is too short. Paste the full job post so I can read its requirements.", // JPG 1e + full stop
  notAJobPost:
    "This doesn't look like a job post. Try pasting the role description and requirements.", // v2
  resumeEmpty: "Paste your resume text or upload a PDF before checking.", // v2
  wrongFileType: "Wrong file type. Upload a PDF, or paste your resume text.", // v2, "Please" removed (copy rules)
  fileTooBig:
    "This file is too big (over 5 MB). Try a smaller PDF or paste the text instead.", // JPG 1d
};

/*
  Is this the sample? Same text, ignoring spaces and line breaks.
  Sample job post + sample resume = a demo check: saved answers, no AI, never
  counted (lib/ai/checks.ts). An edited sample counts as the person's own input.
*/
export const sameText = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
export const isSampleJobPost = (text: string) => sameText(text, SAMPLE_JOB_POST);
export const isSampleResume = (text: string) => sameText(text, SAMPLE_RESUME);

// ---------- Checks ----------

const MIN_JOB_POST_LENGTH = 50; // same as prototype-v2
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

// Words that usually appear in a job post (same list as prototype-v2).
const JOB_POST_WORDS =
  /(require|skill|experience|role|responsib|analyst|manage|team|work|must|excel|sql)/i;

// Returns an error message, or null if the job post is fine.
export function checkJobPost(text: string): string | null {
  const value = text.trim();
  if (!value) return ERRORS.jobPostEmpty;
  if (value.length < MIN_JOB_POST_LENGTH) return ERRORS.jobPostTooShort;
  if (!JOB_POST_WORDS.test(value)) return ERRORS.notAJobPost;
  return null;
}

// Returns an error message, or null if the file is a PDF under 5 MB.
export function checkPdfFile(file: File): string | null {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return ERRORS.wrongFileType;
  if (file.size > MAX_PDF_BYTES) return ERRORS.fileTooBig;
  return null;
}

// Short title for the "Job post added" chip: the first line, without "[Sample]".
export function jobPostTitle(text: string): string {
  const firstLine = text.trim().split("\n")[0].replace("[Sample]", "").trim();
  return firstLine.length > 68 ? `${firstLine.slice(0, 68)}…` : firstLine;
}
