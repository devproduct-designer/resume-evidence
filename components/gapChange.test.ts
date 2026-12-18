import { describe, expect, it } from "vitest";
import { canChangeAnswer } from "./useGapLoop";

// "Change answer" (Dev, 3b): only while the open gap's pick can still change.
describe("Change answer pencil", () => {
  it("shows after a quick reply, until the gap is finished", () => {
    expect(canChangeAnswer({ name: "form", path: "similar" })).toBe(true);
    expect(canChangeAnswer({ name: "havent" })).toBe(true);
    expect(canChangeAnswer({ name: "drafting", path: "used", values: ["x"], role: "" })).toBe(true);
  });
  it("not before a pick, and not once the gap is declined", () => {
    expect(canChangeAnswer({ name: "choice" })).toBe(false);
    expect(canChangeAnswer({ name: "loading" })).toBe(false);
    expect(canChangeAnswer({ name: "declined" })).toBe(false);
  });
});
