import { describe, expect, it } from "vitest";
import { CHAT } from "./s4Copy";

describe("location blocker in the chat (Dev, 19 Dec)", () => {
  it("one plain line with the job post's own words", () => {
    expect(CHAT.locationNote("On-site, Berlin")).toBe("One thing to check: this job is On-site, Berlin.");
  });
});
