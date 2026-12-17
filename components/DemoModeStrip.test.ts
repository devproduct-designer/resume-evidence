import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import DemoModeStrip, { DEMO_MODE_TEXT } from "./DemoModeStrip";

const render = () => renderToStaticMarkup(createElement(DemoModeStrip));

afterEach(() => vi.unstubAllEnvs());

describe("demo mode strip", () => {
  it("shows in mock mode", () => {
    vi.stubEnv("AI_MODE", "mock");
    expect(render()).toContain(DEMO_MODE_TEXT);
  });

  it("shows when AI_MODE is missing (mock is the default)", () => {
    vi.stubEnv("AI_MODE", "");
    expect(render()).toContain(DEMO_MODE_TEXT);
  });

  it("never shows in live mode", () => {
    vi.stubEnv("AI_MODE", "live");
    expect(render()).toBe("");
  });
});
