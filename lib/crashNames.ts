// The only error names that may be logged after a crash in the browser.
// Anything else becomes "Other", so no text of the person's can ever slip into a log.
export const CRASH_NAMES = ["Error", "TypeError", "RangeError", "ReferenceError", "SyntaxError", "NotFoundError", "ChunkLoadError", "Other"] as const;
export type CrashName = (typeof CRASH_NAMES)[number];

export function crashName(error: unknown): CrashName {
  const name = typeof error === "object" && error !== null && "name" in error ? error.name : "";
  return CRASH_NAMES.find((n) => n === name) ?? "Other";
}
