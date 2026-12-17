import { describe, expect, it } from "vitest";
import { countStatuses, firstGap, groupCards, markWrong, resultsKind } from "./board";
import type { Card, CardStatus } from "./types";

// A small card with only what the board needs.
function card(id: string, status: CardStatus, mustHave = false): Card {
  return {
    id,
    requirement: `Req ${id}`,
    jobPostLine: `Line ${id}`,
    mustHave,
    status,
    gapCategory: null,
    hintLine: null,
    resumeLine: status === "shown" ? `Resume line ${id}` : null,
    suggestion: null,
  };
}

const CARDS = [
  card("r1", "shown", true),
  card("r2", "not_shown"),
  card("r3", "needs_input"),
  card("r4", "needs_input", true),
  card("r5", "shown"),
  card("r6", "not_shown", true),
];

describe("S4 board", () => {
  it("groups cards: gaps in gap order (must-haves first), shown in job-post order", () => {
    const g = groupCards(CARDS);
    expect(g.needsInput.map((c) => c.id)).toEqual(["r4", "r3"]);
    expect(g.notShown.map((c) => c.id)).toEqual(["r6", "r2"]);
    expect(g.shown.map((c) => c.id)).toEqual(["r1", "r5"]);
    expect(g.related).toEqual([]);
  });

  it("every card is in exactly one group", () => {
    const g = groupCards(CARDS);
    const all = [...g.needsInput, ...g.notShown, ...g.related, ...g.shown].map((c) => c.id).sort();
    expect(all).toEqual(CARDS.map((c) => c.id).sort());
  });

  it('"This is wrong" moves a Shown card to Needs your input, and the counts follow', () => {
    const after = markWrong(CARDS, "r1");
    expect(after.find((c) => c.id === "r1")?.status).toBe("needs_input");
    expect(countStatuses(after)).toEqual({ shown: 1, related: 0, needsInput: 3, notShown: 2, total: 6 });
    expect(CARDS[0].status).toBe("shown"); // the old list is not changed
  });

  it('"This is wrong" does nothing to a card that is not Shown', () => {
    expect(markWrong(CARDS, "r2")).toEqual(CARDS);
    expect(markWrong(CARDS, "nope")).toEqual(CARDS);
  });

  it("the first gap is the first Needs your input card in gap order", () => {
    expect(firstGap(CARDS)?.id).toBe("r4");
    expect(firstGap([card("r1", "shown"), card("r2", "not_shown")])).toBeNull();
  });

  it("all shown only when every card is shown", () => {
    expect(resultsKind(countStatuses([card("r1", "shown"), card("r2", "shown")]))).toBe("all_shown");
    expect(resultsKind(countStatuses(CARDS))).toBe("gaps");
    expect(resultsKind(countStatuses([]))).toBe("gaps");
  });

  it("few shown (4c) only when Shown is 1/4 of the total or less", () => {
    const of = (shown: number, total: number) =>
      Array.from({ length: total }, (_, i) => card(`r${i + 1}`, i < shown ? "shown" : "needs_input"));
    expect(resultsKind(countStatuses(of(2, 12)))).toBe("few_shown");
    expect(resultsKind(countStatuses(of(3, 12)))).toBe("few_shown"); // exactly 1/4 counts (JPG 4c)
    expect(resultsKind(countStatuses(of(4, 12)))).toBe("gaps");
    expect(resultsKind(countStatuses(of(0, 5)))).toBe("few_shown");
    expect(resultsKind(countStatuses(of(1, 4)))).toBe("few_shown");
    expect(resultsKind(countStatuses(of(2, 5)))).toBe("gaps");
    // Related work is not shown: 1 shown + 3 related of 12 is still few
    const related = of(1, 12).map((c, i) => (i >= 1 && i <= 3 ? { ...c, status: "related" as const } : c));
    expect(resultsKind(countStatuses(related))).toBe("few_shown");
  });
});
