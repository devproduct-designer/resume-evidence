"use client";

import { useEffect, useRef } from "react";
import { formatNumber } from "@/lib/admin/maths";

const DURATION_MS = 600;

/*
  Counts from 0 to the number, once, when the page opens. Only the visible text
  moves: screen readers get the real number at once, and with "reduce motion"
  nothing moves. A new date range shows its number straight away.
*/
export default function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const played = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = formatNumber(value); // always the real number first, also after a new date range
    if (played.current || value === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / DURATION_MS);
      el.textContent = formatNumber(Math.round(value * (1 - (1 - progress) ** 3))); // fast first, slow at the end
      if (progress < 1) frame = requestAnimationFrame(step);
      else played.current = true;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span ref={ref} aria-hidden="true">
        {formatNumber(value)}
      </span>
      <span className="sr-only">{formatNumber(value)}</span>
    </>
  );
}
