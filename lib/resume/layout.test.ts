import { describe, expect, it } from "vitest";
import { SAMPLE_RESUME } from "../../components/s1Copy";
import { buildResume, readLines } from "./build";
import { layoutRows, splitDate } from "./layout";

const rows = (text: string) => layoutRows(readLines(text));
const HEAD = "Asha Rao\nasha@sample-mail.com\n\nEXPERIENCE\n";

describe("dates on the right", () => {
  it.each([
    ["Product Designer, Northwheel Logistics (Mar 2023 – Present)", "Product Designer, Northwheel Logistics", "Mar 2023 – Present"],
    ["Product Designer, Northwheel Logistics     Mar 2023 – Present", "Product Designer, Northwheel Logistics", "Mar 2023 – Present"],
    ["Northstar Retail · 2022–Present", "Northstar Retail", "2022–Present"],
    ["Analyst | Acme | 06/2019 - 07/2021", "Analyst | Acme", "06/2019 - 07/2021"],
    ["Store Lead, Metro Mart, June 2019 to July 2021", "Store Lead, Metro Mart", "June 2019 to July 2021"],
    ["B.Com (2020)", "B.Com", "2020"],
  ])("%s", (text, left, right) => expect(splitDate(text)).toEqual({ left, right }));

  it("a sentence is not a role", () => {
    expect(splitDate("Joined the stock team in 2022")).toBeNull();
    expect(splitDate("Worked with the finance team from 2019 to 2021")).toBeNull();
    expect(splitDate("Excel, SQL, Google Sheets")).toBeNull();
  });
});

describe("rows", () => {
  it("the sample: section and role on one line become two rows", () => {
    expect(rows(SAMPLE_RESUME).slice(0, 4)).toMatchObject([
      { kind: "name", text: "RIYA SHARMA" },
      { kind: "contact" },
      { kind: "heading", text: "EXPERIENCE" },
      { kind: "role", left: "Operations Executive, Northstar Retail", right: "2022–Present" },
    ]);
  });

  it("role on two lines: the dates go next to the first line", () => {
    expect(rows(`${HEAD}Operations Executive\nNorthstar Retail · 2022–Present\n- Counted stock.`).slice(3)).toEqual([
      { kind: "role", left: "Operations Executive", right: "2022–Present" },
      { kind: "role", left: "Northstar Retail", right: "", tight: true },
      { kind: "bullet", text: "Counted stock." },
    ]);
  });

  it("dates on a line of their own go next to the role", () => {
    expect(rows(`${HEAD}Store Lead, Metro Mart\n2019 – 2021\n- Counted stock.`)[3]).toEqual({ kind: "role", left: "Store Lead, Metro Mart", right: "2019 – 2021" });
  });

  it("section names in capitals; a normal line that starts like one stays normal", () => {
    const r = rows("Asha Rao\n\nKey Skills:\nExcel\n\nLanguages: English, Hindi\n\nExperience with stock counts in 3 busy stores");
    expect(r.slice(1)).toEqual([
      { kind: "heading", text: "KEY SKILLS" },
      { kind: "text", text: "Excel" },
      { kind: "heading", text: "LANGUAGES" },
      { kind: "text", text: "English, Hindi" },
      { kind: "text", text: "Experience with stock counts in 3 busy stores" },
    ]);
  });

  it("a title between the name and the contact line is part of the name block", () => {
    expect(rows("Tara Velinkar\nUI/UX Designer\nPune | tara@example.com\n\nSummary\nHello there").map((r) => r.kind)).toEqual(["name", "contact", "contact", "heading", "text"]);
  });

  it("only the look changes: the text itself stays as written", () => {
    expect(buildResume(SAMPLE_RESUME, { roles: [], projects: [] }, [], "top").plain).toBe(SAMPLE_RESUME);
  });
});
