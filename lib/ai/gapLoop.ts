import { groupCards } from "./board";
import type { Card, CardStatus } from "./types";

/*
  S5 GAP LOOP LOGIC. Pure functions: cards in, new cards out. No screen.
  The cards stay the ONE source of truth: the chat, the board, the counts and
  the mobile sheet all read from them, so they can never disagree.
  Tested in lib/ai/gapLoop.test.ts.
*/

// After this many finished gaps, the chat asks "Continue, or build your resume now?" (Dev, decision 2).
export const CHECKPOINT_EVERY = 5;

// The next gap to ask: the first Needs your input card in gap order (must-haves first, then job-post order).
export function nextGap(cards: Card[], skipId?: string): Card | null {
  return groupCards(cards).needsInput.find((c) => c.id !== skipId) ?? null;
}

/*
  "Gap 2 of 3". done = Needs-your-input gaps finished in this loop.
  The gap being answered is still Needs your input, so it's in the count.
*/
export function gapPosition(cards: Card[], doneCount: number): { n: number; of: number } {
  return { n: doneCount + 1, of: doneCount + groupCards(cards).needsInput.length };
}

// Show the checkpoint after every 5th finished gap, if any gap is left.
export function isCheckpoint(doneCount: number, cards: Card[]): boolean {
  return doneCount > 0 && doneCount % CHECKPOINT_EVERY === 0 && groupCards(cards).needsInput.length > 0;
}

// "Looks right ✓": the card moves to Shown (or Related work added) with the user's line.
export function acceptLine(
  cards: Card[],
  id: string,
  { line, status, role }: { line: string; status: "shown" | "related"; role: string },
): Card[] {
  const order = Math.max(0, ...cards.map((c) => c.addedOrder ?? 0)) + 1;
  return cards.map((c) => (c.id === id ? { ...c, status, addedLine: line, addedRole: role, addedOrder: order } : c));
}

// "I haven't done this" → "No": the card is Not shown, nothing is added (CLAUDE.md).
export function declineGap(cards: Card[], id: string): Card[] {
  return cards.map((c) => (c.id === id ? withoutLine({ ...c, status: "not_shown" }) : c));
}

// "Undo" on the toast: the line is removed and the card goes back where it was.
export function undoLine(cards: Card[], id: string, previous: CardStatus): Card[] {
  return cards.map((c) => (c.id === id ? withoutLine({ ...c, status: previous }) : c));
}

// A copy of the card without the added line (the original card is not changed).
function withoutLine(card: Card): Card {
  const copy = { ...card };
  delete copy.addedLine;
  delete copy.addedRole;
  delete copy.addedOrder;
  return copy;
}

// S6 "Change": the user's own edit of an added line (checked with checkEditedLine before).
export function changeLine(cards: Card[], id: string, line: string): Card[] {
  return cards.map((c) => (c.id === id && c.addedLine ? { ...c, addedLine: line } : c));
}

// The added lines, in the order they were added (S6 list, S7 resume).
export function addedLines(cards: Card[]): Card[] {
  return cards.filter((c) => c.addedLine).sort((a, b) => (a.addedOrder ?? 0) - (b.addedOrder ?? 0));
}

// New lines so far, for the end of the loop (JPG 5d "You added 2 new lines…").
export function addedCounts(cards: Card[]): { lines: number; related: number } {
  const added = cards.filter((c) => c.addedLine);
  return { lines: added.filter((c) => c.status === "shown").length, related: added.filter((c) => c.status === "related").length };
}
