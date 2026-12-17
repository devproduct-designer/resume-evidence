import type { Card } from "./types";
import { countStatuses, orderGaps, type StatusCounts } from "./counts";

/*
  S4 BOARD LOGIC. Pure functions: cards in, new data out. No screen, no browser,
  so they are tested with vitest (lib/ai/board.test.ts).
*/

export type BoardGroups = {
  needsInput: Card[]; // in gap order: must-haves first (same order the gap loop asks)
  notShown: Card[]; // gap order too
  related: Card[]; // only after the gap loop (S5); empty in S4
  shown: Card[]; // job-post order
};

// The three groups a person sees, in the order of CLAUDE.md / prototype-v2.
export type GroupKey = "needsInput" | "notShown" | "shown";

export function groupCards(cards: Card[]): BoardGroups {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const gaps = orderGaps(cards).map((id) => byId.get(id)!);
  return {
    needsInput: gaps.filter((c) => c.status === "needs_input"),
    notShown: gaps.filter((c) => c.status === "not_shown"),
    related: cards.filter((c) => c.status === "related"),
    shown: cards.filter((c) => c.status === "shown"),
  };
}

/*
  "This is wrong" on a Shown card: it moves to Needs your input.
  Returns a NEW list (the old one is not changed), so React sees the change.
  Only a Shown card can be marked wrong; anything else is left as it is.
*/
export function markWrong(cards: Card[], id: string): Card[] {
  return cards.map((c) => (c.id === id && c.status === "shown" ? { ...c, status: "needs_input" } : c));
}

// The first gap the chat offers ("Start with …?"): first Needs your input card in gap order.
export function firstGap(cards: Card[]): Card | null {
  return groupCards(cards).needsInput[0] ?? null;
}

/*
  Which version of the results message to show:
  - "all_shown": every requirement is shown (JPG 4b). Nothing to add.
  - "few_shown": Shown is less than 1/4 of the total (JPG 4c, Dev's rule).
    "This role may not be a close fit." Related work is never counted as shown.
  - "gaps": at least one gap to look at.
*/
export type ResultsKind = "all_shown" | "few_shown" | "gaps";

export function resultsKind(counts: StatusCounts): ResultsKind {
  if (counts.total === 0) return "gaps";
  if (counts.shown === counts.total) return "all_shown";
  // shown < total / 4, written without fractions: 3 of 12 → 12 < 12 → no; 2 of 12 → 8 < 12 → yes
  if (counts.shown * 4 < counts.total) return "few_shown";
  return "gaps";
}

// Re-exported so S4 screens take every number from one place.
export { countStatuses };
