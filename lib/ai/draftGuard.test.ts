import { describe, expect, it } from "vitest";
import { checkDraft, checkEditedLine, looksNotEnglish, userWordParts } from "./draftGuard";

// Short helper: the kinds + words of the problems, e.g. ["level:Led"].
const problems = (line: string, answers: string[], confirmedNames = "") =>
  checkDraft(line, { answers, confirmedNames }).map((p) => (p.word ? `${p.kind}:${p.word}` : p.kind));

describe("draft guard: a faithful line passes", () => {
  it("English answer, same facts", () => {
    expect(
      problems("Updated a weekly Tableau board for stock returns and shared snapshots in Monday reviews.", [
        "I updated a weekly Tableau board for stock returns and shared snapshots in our Monday review.",
      ]),
    ).toEqual([]);
  });

  it("Hinglish answer, cleaned into English with the same meaning", () => {
    expect(problems("Built a weekly stock report in Excel.", ["maine excel mein weekly stock report banaya"])).toEqual([]);
  });

  it("the requirement the user said 'I've used it' to counts for NAMES only", () => {
    expect(problems("Updated an existing Tableau board.", ["updating an existing board"], "Tableau dashboards")).toEqual([]);
    expect(problems("Updated an existing Tableau board.", ["updating an existing board"])).toEqual(["name:Tableau"]);
    // …but never for level words in it
    expect(problems("Managed small ops shifts.", ["planned the shift list"], "Managing small ops shifts")).toEqual(["level:Managed"]);
  });

  it("trained / mentored / coached only if the user said them", () => {
    expect(problems("Trained new joiners to scan and pack orders.", ["I showed new joiners how to scan and pack orders"])).toEqual(["level:Trained"]);
    expect(problems("Mentored new joiners.", ["helped new joiners"])).toEqual(["level:Mentored"]);
    expect(problems("Coached the packing team.", ["worked with the packing team"])).toEqual(["level:Coached"]);
    // Said in the answer (any form, also inside Hinglish) → fine
    expect(problems("Trained new joiners on scanning.", ["new joiners ko training di scanning ki"])).toEqual([]);
    expect(problems("Coached new staff on packing.", ["I coach new staff on packing"])).toEqual([]);
    // The user's own verb is always fine
    expect(problems("Showed new joiners how to scan and pack orders.", ["I showed new joiners how to scan and pack orders"])).toEqual([]);
  });
});

describe("draft guard: numbers", () => {
  it("a number the user never said fails", () => {
    expect(problems("Checked reorder quantities for 3 warehouses.", ["checked reorder quantities with warehouse leads"])).toEqual(["number:3"]);
  });

  it("number words and Hinglish number words count", () => {
    expect(problems("Worked with a team of 5 people.", ["paanch logon ki team ke saath kaam kiya"])).toEqual([]);
    expect(problems("Trained five new staff.", ["trained 5 new staff"])).toEqual([]);
    expect(problems("Followed up with 20–25 vendors.", ["approx 20-25 vendors follow up"])).toEqual([]);
    // 25 is new, and the user's 20 is gone
    expect(problems("Followed up with 25+ vendors.", ["approx 20 vendors follow up"])).toEqual(["number:25", "dropped_number:20"]);
  });

  it("'delay kam hua' can't become 'Reduced delays by 30%'", () => {
    expect(problems("Reduced delays by 30%.", ["delay kam hua"])).toEqual(["number:30"]);
  });
});

describe("draft guard: tools and names", () => {
  it("a tool the user never named fails", () => {
    expect(problems("Built charts in Excel and Power BI.", ["made charts in excel"])).toEqual(["name:Power", "name:BI"]);
    expect(problems("Wrote SQL reports.", ["wrote reports"])).toEqual(["name:SQL"]);
  });

  it("the first word is a verb and is not checked as a name", () => {
    expect(problems("Prepared daily handover notes.", ["daily handover notes prepare kiye"])).toEqual([]);
  });
});

describe("draft guard: level words (no level inflation)", () => {
  it('"helped the team" must not become "led the team"', () => {
    expect(problems("Led the team on weekly stock counts.", ["helped the team with weekly stock counts"])).toEqual(["level:Led"]);
    expect(problems("Managed vendor follow-ups.", ["did vendor follow-ups with my senior"])).toEqual(["level:Managed"]);
  });

  it("the same family in Hinglish or English is fine", () => {
    expect(problems("Led a team of warehouse staff.", ["maine warehouse staff ki team lead kiya"])).toEqual([]);
    expect(problems("Managed the returns desk.", ["returns desk manage kiya"])).toEqual([]);
  });

  it('"sambhala" (handled) does not allow "managed"', () => {
    expect(problems("Managed the returns desk.", ["returns desk sambhala"])).toEqual(["level:Managed"]);
    expect(problems("Handled the returns desk.", ["returns desk sambhala"])).toEqual([]);
  });
});

describe("draft guard: result words", () => {
  it("a result the user never said fails", () => {
    expect(problems("Reduced delays in weekly orders.", ["tracked delays in weekly orders"])).toEqual(["outcome:Reduced"]);
    expect(problems("Improved the returns process.", ["worked on the returns process"])).toEqual(["outcome:Improved"]);
  });

  it("Hinglish result words count (Dev's list)", () => {
    expect(problems("Reduced late deliveries.", ["late deliveries kam kiya"])).toEqual([]);
    expect(problems("Increased weekly orders.", ["weekly orders badhaya"])).toEqual([]);
    expect(problems("Saved time on stock counts.", ["stock count mein time bachaya"])).toEqual([]);
    expect(problems("Improved the tracker.", ["tracker improve kiya"])).toEqual([]);
  });
});

describe("draft guard: English only, never empty or too long", () => {
  it("a Hinglish line fails", () => {
    expect(problems("Maine Excel mein report banaya.", ["maine excel mein report banaya"])).toEqual(["not_english"]);
    expect(looksNotEnglish("Built a weekly report in Excel.")).toBe(false);
    expect(looksNotEnglish("स्टॉक रिपोर्ट बनाई")).toBe(true);
  });

  it("empty and too long", () => {
    expect(problems("  ", ["x"])).toEqual(["empty"]);
    expect(problems("Checked stock ".repeat(30), ["checked stock"])).toEqual(["too_long"]);
  });
});

describe("edited line (Save line)", () => {
  it("the user's own words pass; only empty, too long and Hinglish fail", () => {
    expect(checkEditedLine("Led weekly stock counts for 3 warehouses.")).toBeNull();
    expect(checkEditedLine("  ")).toBe("empty");
    expect(checkEditedLine("x".repeat(301))).toBe("too_long");
    expect(checkEditedLine("weekly report banaya tha")).toBe("not_english");
  });
});

describe("underline: the user's own words", () => {
  it("marks the user's words and joins them across small words", () => {
    const parts = userWordParts("Updated a weekly Tableau board for stock returns in Monday reviews.", [
      "updated weekly tableau board, stock returns",
    ]);
    expect(parts.filter((p) => p.mine).map((p) => p.text)).toEqual(["Updated a weekly Tableau board for stock returns"]);
    expect(parts.filter((p) => !p.mine).map((p) => p.text).join("")).toBe(" in Monday reviews.");
    // Punctuation is never underlined
    const end = userWordParts("Built a weekly report.", ["weekly report"]);
    expect(end.slice(-2)).toEqual([
      { text: "weekly report", mine: true },
      { text: ".", mine: false },
    ]);
  });

  it("translated words are not underlined", () => {
    const parts = userWordParts("Built a weekly report in Excel.", ["maine excel mein weekly report banaya"]);
    expect(parts.filter((p) => p.mine).map((p) => p.text)).toEqual(["weekly report in Excel"]);
  });
});

describe("draft guard: numbers the user gave must stay (Dev 2026-12-17)", () => {
  it("'5 logon' can't become 'a team of people'", () => {
    expect(problems("Built a shift schedule for a team of people.", ["maine 5 logon ki shift ka schedule banaya"])).toEqual([
      "dropped_number:5",
    ]);
  });

  it("kept as digits or as a word is fine", () => {
    expect(problems("Built a shift schedule for a team of 5.", ["maine 5 logon ki shift ka schedule banaya"])).toEqual([]);
    expect(problems("Built a shift schedule for a team of five.", ["maine 5 logon ki shift ka schedule banaya"])).toEqual([]);
    expect(problems("Checked 1,200 orders a week.", ["checked 1200 orders a week"])).toEqual([]);
  });

  it("every number counts, from every answer", () => {
    expect(problems("Checked 40 orders a day.", ["I checked 40 orders a day", "for 2 warehouses"])).toEqual(["dropped_number:2"]);
  });

  it("number WORDS in the answer are not required ('do', 'one' are often not numbers)", () => {
    expect(problems("Built a shift schedule.", ["paanch logon ki shift ka schedule banaya"])).toEqual([]);
    expect(problems("Built the report for the team.", ["I made one report for the team"])).toEqual([]);
  });
});

describe("draft guard: no I / my / me in an AI draft (Dev 2026-12-17)", () => {
  it("blocks I, my, me, also when the user wrote them", () => {
    expect(problems("Built a weekly Excel report for my manager.", ["weekly excel report for my manager"])).toEqual(["pronoun:my"]);
    expect(problems("I updated the weekly board.", ["I updated the weekly board"])).toEqual(["pronoun:I"]);
    expect(problems("Helped the supervisor, who asked me to plan shifts.", ["helped the supervisor, he asked me to plan shifts"])).toEqual([
      "pronoun:me",
    ]);
    expect(problems("I've updated the board.", ["I've updated the board"])).toEqual(["pronoun:I"]);
  });

  it("words that only contain the letters are fine", () => {
    expect(problems("Mentioned items in the weekly summary email.", ["mentioned items in the weekly summary email"])).toEqual([]);
  });

  it("the user's own edit may use I / my / me (checkEditedLine)", () => {
    expect(checkEditedLine("I built the weekly report for my manager.")).toBeNull();
  });
});
