import { expect, it } from "vitest";
import { crashName } from "./crashNames";

it("logs only a known error name, never the message or any other text", () => {
  expect(crashName(new TypeError("Asha Rao, 98765"))).toBe("TypeError");
  expect(crashName(new DOMException("x", "NotFoundError"))).toBe("NotFoundError");
  const odd = new Error("x");
  odd.name = "Asha Rao, 98765";
  expect(crashName(odd)).toBe("Other");
  expect(crashName("my resume text")).toBe("Other");
  expect(crashName(null)).toBe("Other");
});
