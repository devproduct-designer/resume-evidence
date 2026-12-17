import { describe, expect, it } from "vitest";
import { groupCards } from "./board";
import { countStatuses } from "./counts";
import { acceptLine, addedCounts, addedLines, changeLine, declineGap, gapPosition, isCheckpoint, nextGap, undoLine } from "./gapLoop";
import type { Card, CardStatus } from "./types";

function card(id: string, status: CardStatus, mustHave = false): Card {
  return { id, requirement: `Req ${id}`, jobPostLine: `Line ${id}`, mustHave, status, gapCategory: null, hintLine: null, resumeLine: null, suggestion: null };
}

// 12 cards like the sample: 7 shown, 3 needs input (r5 is a must-have), 2 not shown.
const START: Card[] = [
  ...["r1", "r2", "r3", "r4", "r6", "r7", "r8"].map((id) => card(id, "shown")),
  card("r9", "needs_input"),
  card("r10", "needs_input"),
  card("r5", "needs_input", true),
  card("r11", "not_shown"),
  card("r12", "not_shown"),
];

describe("gap loop order and position", () => {
  it("must-haves first, then job-post order", () => {
    expect(nextGap(START)?.id).toBe("r5");
    expect(nextGap(START, "r5")?.id).toBe("r9");
  });

  it("'Gap 1 of 3', then 'Gap 2 of 3' after one is done", () => {
    expect(gapPosition(START, 0)).toEqual({ n: 1, of: 3 });
    const after = acceptLine(START, "r5", { line: "Checked reorder quantities.", status: "shown", role: "" });
    expect(gapPosition(after, 1)).toEqual({ n: 2, of: 3 });
  });
});

describe("Looks right ✓, Undo, I haven't done this → No", () => {
  it("accepting moves the card to Shown with the line; counts still add up", () => {
    const after = acceptLine(START, "r9", { line: "Updated a weekly Tableau board.", status: "shown", role: "Northstar Retail (2022–Present)" });
    const c = after.find((x) => x.id === "r9")!;
    expect(c).toMatchObject({ status: "shown", addedLine: "Updated a weekly Tableau board.", addedRole: "Northstar Retail (2022–Present)", addedOrder: 1 });
    expect(countStatuses(after)).toEqual({ shown: 8, related: 0, needsInput: 2, notShown: 2, total: 12 });
    expect(START.find((x) => x.id === "r9")!.status).toBe("needs_input"); // the old list is not changed
  });

  it("Similar work → Related work added, never counted as shown", () => {
    const after = acceptLine(START, "r9", { line: "Built weekly return charts in Excel.", status: "related", role: "" });
    expect(countStatuses(after)).toEqual({ shown: 7, related: 1, needsInput: 2, notShown: 2, total: 12 });
    expect(addedCounts(after)).toEqual({ lines: 0, related: 1 });
  });

  it("added lines come first in Shown, in the order they were added (JPG 5d)", () => {
    let cards = acceptLine(START, "r9", { line: "First.", status: "shown", role: "" });
    cards = acceptLine(cards, "r5", { line: "Second.", status: "shown", role: "" });
    expect(groupCards(cards).shown.slice(0, 3).map((c) => c.id)).toEqual(["r9", "r5", "r1"]);
  });

  it("Undo removes the line and returns the card where it was", () => {
    const added = acceptLine(START, "r11", { line: "Wrote SAP reports.", status: "shown", role: "" });
    const undone = undoLine(added, "r11", "not_shown");
    expect(undone.find((x) => x.id === "r11")).toEqual(card("r11", "not_shown"));
    expect(countStatuses(undone)).toEqual(countStatuses(START));
  });

  it("'No' → Not shown, nothing added", () => {
    const after = declineGap(START, "r10");
    expect(after.find((x) => x.id === "r10")).toEqual(card("r10", "not_shown"));
    expect(addedCounts(after)).toEqual({ lines: 0, related: 0 });
  });
});

describe("checkpoint every 5 gaps", () => {
  const many = Array.from({ length: 11 }, (_, i) => card(`g${i}`, "needs_input"));
  it("after 5 done with gaps left: yes; otherwise no", () => {
    const fiveDone = many.map((c, i) => (i < 5 ? { ...c, status: "shown" as const } : c));
    expect(isCheckpoint(5, fiveDone)).toBe(true); // "5 done, 6 left"
    expect(isCheckpoint(4, fiveDone)).toBe(false);
    expect(isCheckpoint(0, many)).toBe(false);
    const allDone = many.map((c) => ({ ...c, status: "shown" as const }));
    expect(isCheckpoint(10, allDone)).toBe(false); // nothing left → the end card instead
  });
});

describe("S6: changing and listing added lines", () => {
  it("Change replaces only that card's line; cards without a line are untouched", () => {
    const cards = [
      { ...card("a", "needs_input"), status: "shown" as const, addedLine: "Old line.", addedRole: "", addedOrder: 2 },
      { ...card("b", "needs_input"), status: "related" as const, addedLine: "Related line.", addedRole: "", addedOrder: 1 },
      card("c", "not_shown"),
    ];
    const changed = changeLine(cards, "a", "New line.");
    expect(changed[0].addedLine).toBe("New line.");
    expect(changeLine(cards, "c", "x")[2]).toEqual(cards[2]);
    expect(addedLines(changed).map((c) => c.id)).toEqual(["b", "a"]); // in the order added
  });
});
