// The sums behind /admin. Pure functions: numbers in, numbers or text out (tested in maths.test.ts).
// null always means "not measured", never 0. It's shown as "—".

export const MISSING = "—";

// 1234 → "1,234"
export function formatNumber(value: number | null): string {
  return value === null ? MISSING : value.toLocaleString("en-US");
}

// 15 of 28 → "53.6%". Nothing to divide by → "—".
export function percent(part: number | null, whole: number | null): string {
  return part === null || !whole ? MISSING : `${((part / whole) * 100).toFixed(1)}%`;
}

export type Change = { direction: "up" | "down" | "same"; text: string };
/*
  Now against the period before.
  12 after 10 → up "20.0%". From 0 there is no percentage, so it says how many more.
  null: the period before wasn't fully measured, so there's nothing honest to compare.
*/
export function change(now: number, before: number | null): Change | null {
  if (before === null) return null;
  if (now === before) return { direction: "same", text: "No change" };
  const direction = now > before ? "up" : "down";
  if (before === 0) return { direction, text: `${formatNumber(now)} more` };
  return { direction, text: percent(Math.abs(now - before), before) };
}

export type FunnelStep = {
  title: string;
  value: number;
  ofFirst: string; // share of the first step
  size: number; // 0–100, against the biggest step
  toNext: { kind: "drop" | "more" | "same"; count: number; share: string } | null; // null on the last step
};
export function funnelSteps(stages: { title: string; value: number }[]): FunnelStep[] {
  const max = Math.max(1, ...stages.map((stage) => stage.value));
  return stages.map(({ title, value }, i) => {
    const next = stages[i + 1];
    const count = next ? Math.abs(value - next.value) : 0;
    return {
      title,
      value,
      ofFirst: percent(value, stages[0].value),
      size: (value / max) * 100,
      toNext: next ? { kind: next.value < value ? "drop" : next.value > value ? "more" : "same", count, share: percent(count, value) } : null,
    };
  });
}

// Ratings 5, 4, 4 → "4.3". None → "—".
export function average(values: number[]): string {
  return values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1) : MISSING;
}
