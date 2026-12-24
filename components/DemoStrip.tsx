"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

/*
  "Is a demo check running right now?" A tiny shared value:
  StartFlow sets it (stage 1 says demo or live), the strip at the top reads it.
  Like a light switch both can see: one flips it, the other shows it.
*/
let demoRunning = false;
const listeners = new Set<() => void>();

export function setDemoRunning(value: boolean) {
  if (demoRunning === value) return;
  demoRunning = value;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/*
  The strip shows only when demo answers are really in use:
  - demo mode (AI_MODE isn't live): always, every answer is a saved one
  - live mode: only while a check with the sample is running or showing
  Never on /admin: the numbers there are real.
  text/secondary on bg/subtle = 4.80:1 (passes 4.5:1).
*/
export default function DemoStrip({ live, text }: { live: boolean; text: string }) {
  const running = useSyncExternalStore(subscribe, () => demoRunning, () => false);
  const onAdmin = usePathname() === "/admin";
  if (onAdmin || (live && !running)) return null;
  return (
    <div className="border-b border-default bg-subtle px-4 py-1.5 text-center">
      <p className="text-balance text-sm leading-5 text-secondary">{text}</p>
    </div>
  );
}
