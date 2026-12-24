import { describe, expect, it } from "vitest";
import { dateRange } from "../../components/admin/format";
import { average, change, formatNumber, funnelSteps, percent } from "./maths";
import { previousDates, rangeDates, rangeFrom } from "./ranges";

const at = (time: string) => Date.parse(time);
const NOON = at("2026-12-25T06:30:00Z"); // 25 Dec, 12:00 in India

describe("date ranges", () => {
  it("since launch by default, also for a made-up range", () => {
    for (const value of [undefined, "", "14d", ["all"]]) expect(rangeFrom(value)).toBe("launch");
    for (const value of ["launch", "7d", "30d", "all"]) expect(rangeFrom(value)).toBe(value);
  });

  it("first day and length of each range, today last", () => {
    expect(rangeDates("launch", NOON)).toEqual(["2026-12-23", "2026-12-24", "2026-12-25"]);
    const ends = (range: "7d" | "30d" | "all") => [rangeDates(range, NOON)[0], rangeDates(range, NOON).at(-1), rangeDates(range, NOON).length];
    expect(ends("7d")).toEqual(["2026-12-19", "2026-12-25", 7]);
    expect(ends("30d")).toEqual(["2026-11-26", "2026-12-25", 30]);
    expect(ends("all")).toEqual(["2026-12-18", "2026-12-25", 8]);
  });

  it("days change at midnight in India, not in London", () => {
    expect(rangeDates("launch", at("2026-12-25T18:29:00Z")).at(-1)).toBe("2026-12-25");
    expect(rangeDates("launch", at("2026-12-25T18:30:00Z")).at(-1)).toBe("2026-12-26");
  });

  it("over a new year and a leap day, without a gap or a double day", () => {
    expect(rangeDates("7d", at("2027-01-02T06:00:00Z"))).toEqual(["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(rangeDates("7d", at("2028-03-02T06:00:00Z"))).toContain("2028-02-29");
  });

  it("never more than the 400 days that are kept, never empty", () => {
    expect(rangeDates("all", at("2029-01-01T06:00:00Z"))).toHaveLength(400);
    expect(rangeDates("launch", at("2026-12-20T06:00:00Z"))).toEqual(["2026-12-20"]);
  });

  it("the period before: the same length, right before, only when it was fully counted", () => {
    expect(previousDates("launch", NOON)).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
    expect(previousDates("7d", NOON)).toBeNull(); // 12–18 Dec: counting started on the 18th
    expect(previousDates("7d", at("2026-12-30T06:00:00Z"))).toBeNull(); // 17 Dec is still in it
    expect(previousDates("7d", at("2026-12-31T06:00:00Z"))?.[0]).toBe("2026-12-18");
    expect(previousDates("launch", at("2027-01-20T06:00:00Z"))).toBeNull();
    expect(previousDates("all", NOON)).toBeNull();
  });
});

describe("change vs the period before", () => {
  it("up, down and the same", () => {
    expect(change(12, 10)).toEqual({ direction: "up", text: "20.0%" });
    expect(change(7, 9)).toEqual({ direction: "down", text: "22.2%" });
    expect(change(0, 4)).toEqual({ direction: "down", text: "100.0%" });
    expect(change(5, 5)).toEqual({ direction: "same", text: "No change" });
    expect(change(0, 0)).toEqual({ direction: "same", text: "No change" });
  });
  it("from 0 there is no percentage; nothing to compare with → null", () => {
    expect(change(6, 0)).toEqual({ direction: "up", text: "6 more" });
    expect(change(6, null)).toBeNull();
  });
});

describe("funnel", () => {
  const steps = (...values: number[]) => funnelSteps(values.map((value, i) => ({ title: `Step ${i}`, value })));

  it("share of the first step and the drop-off between steps", () => {
    const [checks, gaps, downloads] = steps(28, 15, 11);
    expect([checks.ofFirst, gaps.ofFirst, downloads.ofFirst]).toEqual(["100.0%", "53.6%", "39.3%"]);
    expect(checks.toNext).toEqual({ kind: "drop", count: 13, share: "46.4%" });
    expect(gaps.toNext).toEqual({ kind: "drop", count: 4, share: "26.7%" });
    expect(downloads.toNext).toBeNull();
    expect(gaps.size).toBeCloseTo(53.57);
  });

  it("more downloads than gaps or checks: says more, never a negative drop", () => {
    const [checks, gaps, downloads] = steps(2, 1, 4);
    expect(gaps.toNext).toEqual({ kind: "more", count: 3, share: "300.0%" });
    expect(downloads.ofFirst).toBe("200.0%");
    expect([checks.size, downloads.size]).toEqual([50, 100]);
  });

  it("only zeros: no made-up percentages", () => {
    for (const step of steps(0, 0, 0)) expect([step.ofFirst, step.size]).toEqual(["—", 0]);
    expect(steps(0, 0)[0].toNext).toEqual({ kind: "same", count: 0, share: "—" });
  });
});

describe("how numbers and dates look", () => {
  it("numbers, percentages and averages", () => {
    expect([formatNumber(1234), formatNumber(1234567), formatNumber(0), formatNumber(null)]).toEqual(["1,234", "1,234,567", "0", "—"]);
    expect([percent(1, 3), percent(3, 0), percent(null, 5), percent(0, 5)]).toEqual(["33.3%", "—", "—", "0.0%"]);
    expect([average([5, 4, 4]), average([])]).toEqual(["4.3", "—"]);
  });
  it("date ranges", () => {
    expect(dateRange("2026-12-23", "2026-12-25")).toBe("23–25 Dec");
    expect(dateRange("2026-11-26", "2026-12-25", true)).toBe("26 Nov – 25 Dec 2026");
    expect(dateRange("2026-12-23", "2027-01-18")).toBe("23 Dec 2026 – 18 Jan 2027");
    expect(dateRange("2026-12-25", "2026-12-25", true)).toBe("25 Dec 2026");
  });
});
