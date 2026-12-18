import { isLive } from "@/lib/ai/mode";

export const DEMO_MODE_TEXT = "Demo mode: answers here come from sample data, not the real AI.";

/*
  Thin strip at the very top of every screen, only in mock mode (AI_MODE is not "live").
  Server component: it reads the setting on the server, so nothing about the
  key or the mode reaches the browser except this one line of text.
  text/secondary on bg/subtle = 4.80:1 (passes 4.5:1).
*/
export default function DemoModeStrip() {
  if (isLive()) return null;
  return (
    <div className="border-b border-default bg-subtle px-4 py-1.5 text-center">
      <p className="text-balance text-sm leading-5 text-secondary">{DEMO_MODE_TEXT}</p>
    </div>
  );
}
