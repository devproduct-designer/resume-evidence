import { isLive } from "@/lib/ai/mode";
import DemoStrip from "./DemoStrip";

export const DEMO_MODE_TEXT = "Demo mode: answers here come from sample data, not the real AI.";

/*
  Thin strip at the very top of every screen while demo answers are in use.
  Server component: it reads the setting on the server, so nothing about the
  key reaches the browser, only "live: yes/no". DemoStrip decides when to show:
  always in demo mode; in live mode only while a check with the sample runs.
*/
export default function DemoModeStrip() {
  return <DemoStrip live={isLive()} text={DEMO_MODE_TEXT} />;
}
