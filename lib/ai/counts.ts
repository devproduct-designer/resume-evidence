import type { Card } from "./types";

/*
  COUNTS (CLAUDE.md): shown + related + needs input + not shown = total.
  Every screen gets its numbers from here, never from the AI.
*/
export type StatusCounts = {
  shown: number;
  related: number;
  needsInput: number;
  notShown: number;
  total: number;
};

export function countStatuses(cards: Card[]): StatusCounts {
  const counts: StatusCounts = { shown: 0, related: 0, needsInput: 0, notShown: 0, total: cards.length };
  for (const card of cards) {
    if (card.status === "shown") counts.shown++;
    else if (card.status === "related") counts.related++;
    else if (card.status === "needs_input") counts.needsInput++;
    else counts.notShown++;
  }
  // Should never happen. If it does, stop rather than show wrong numbers.
  if (counts.shown + counts.related + counts.needsInput + counts.notShown !== counts.total) {
    throw new Error("Status counts don't add up to the total");
  }
  return counts;
}

/*
  "Grouped gaps so I can ask you one by one": the order the gap loop asks in.
  Gaps are Needs your input and Not shown cards. Must-haves first, then
  Needs your input before Not shown; otherwise job-post order.
*/
export function orderGaps(cards: Card[]): string[] {
  const rank = (c: Card) => (c.mustHave ? 0 : 2) + (c.status === "needs_input" ? 0 : 1);
  return cards
    .filter((c) => c.status === "needs_input" || c.status === "not_shown")
    .map((c, i) => ({ id: c.id, rank: rank(c), i }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((c) => c.id);
}
