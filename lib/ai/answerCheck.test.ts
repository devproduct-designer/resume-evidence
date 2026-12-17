import { describe, expect, it } from "vitest";
import { hasEnoughToDraft, meaningfulWords, needsMore, saysNotDone } from "./answerCheck";
import { mockDraft } from "./fixtures";

describe("is there enough in the answer to draft from?", () => {
  it("greetings, yes/no, test words and keyboard mashing are not enough", () => {
    for (const a of ["Hey", "hey!!", "Hi", "hello", "ok", "Okay.", "yes", "no", "abc", "asdf", "qwerty", "aaaa", "hahaha", "test", "hmm", "idk", "lol ok"]) {
      expect(hasEnoughToDraft([a]), a).toBe(false);
    }
  });

  it("fewer than 3 meaningful words is not enough (small words don't count)", () => {
    expect(hasEnoughToDraft(["I did it"])).toBe(false);
    expect(hasEnoughToDraft(["Excel reports"])).toBe(false);
    expect(hasEnoughToDraft(["the stock and the"])).toBe(false);
    expect(meaningfulWords(["I did the stock counts"])).toEqual(["stock", "counts"]);
  });

  it("real answers are enough, English or Hinglish, across all the answers of a gap", () => {
    expect(hasEnoughToDraft(["Built weekly Excel reports"])).toBe(true);
    expect(hasEnoughToDraft(["vendors ko daily call kiya"])).toBe(true);
    expect(hasEnoughToDraft(["Excel reports", "every Monday"])).toBe(true); // 2 + 2 across two boxes
    expect(hasEnoughToDraft(["Called 5 vendors"])).toBe(true); // a number counts
  });

  it("'I haven't done it' is a real answer on Type something else (it gets declined), not elsewhere", () => {
    expect(saysNotDone(["I haven't done it"])).toBe(true);
    expect(saysNotDone(["nahi kiya"])).toBe(true);
    expect(saysNotDone(["Built weekly Excel reports"])).toBe(false);
    expect(needsMore("other", ["nahi kiya"])).toBe(false);
    expect(needsMore("used", ["nahi kiya"])).toBe(true);
    expect(needsMore("other", ["Hey"])).toBe(true);
  });
});

describe("the mock drafter follows the same rule", () => {
  const req = (path: "used" | "similar" | "other", answer: string) => ({
    step: "draft" as const,
    requirement: "Tableau dashboards",
    path,
    qa: [{ question: "What did you do?", answer }],
  });

  it("'Hey' → an empty line, never '• Hey.'", () => {
    expect(mockDraft(req("used", "Hey"), { inflate: false }).line).toBe("");
    expect(mockDraft(req("similar", "ok"), { inflate: false }).line).toBe("");
  });

  it("a real answer still becomes a line; 'never' on Type something else is kind none", () => {
    expect(mockDraft(req("used", "Built weekly Excel reports"), { inflate: false }).line).toBe("Built weekly Excel reports.");
    expect(mockDraft(req("used", "Hey, I built weekly Excel reports"), { inflate: false }).line).toBe("Built weekly Excel reports.");
    expect(mockDraft(req("other", "I have never used it"), { inflate: false })).toMatchObject({ line: "", kind: "none" });
  });
});
