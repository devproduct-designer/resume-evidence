/*
  Anonymous counts (CLAUDE.md: "Track only anonymous counts").
  One log line per event: a name and numbers. NEVER text, ids, or anything
  from the job post or resume. Shows in the Vercel logs; can move to a real
  analytics tool later without changing the callers.
*/
// Most events are logged only when they happen (n > 0).
// Events in ALWAYS_LOG are logged even at 0, so their rate can be measured.
const ALWAYS_LOG = new Set(["requirement_lines_uncovered", "requirement_lines_still_uncovered"]);
export function track(event: string, n = 1) {
  if (n > 0 || ALWAYS_LOG.has(event)) console.info(JSON.stringify({ event, n }));
}

// Many counts at once, e.g. the guard's { resume_line_rejected: 2, match_missing: 0 }
export function trackAll(counts: Record<string, number>) {
  for (const [event, n] of Object.entries(counts)) track(event, n);
}

// How long one stage took. Logged when it fails too, so slow failures are visible.
export async function timed<T>(stage: string, work: () => Promise<T>): Promise<T> {
  const started = Date.now();
  try {
    return await work();
  } finally {
    console.info(JSON.stringify({ event: "stage_ms", stage, ms: Date.now() - started }));
  }
}

// Token use of one AI call (numbers only), to check the cost estimate.
export function trackUsage(stage: string, usage: { input_tokens: number; output_tokens: number }, effort: string) {
  console.info(
    JSON.stringify({ event: "ai_usage", stage, effort, input_tokens: usage.input_tokens, output_tokens: usage.output_tokens }),
  );
}
