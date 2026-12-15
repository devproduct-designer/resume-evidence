import { useEffect, useState, useSyncExternalStore } from "react";

// "Reduce motion" setting, read safely (false while the page is built on the server).
const REDUCE = "(prefers-reduced-motion: reduce)";
export function useReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );
}

// Typing effect: how many letters to show right now.
// Waits `delayMs` (e.g. for the line's slide-in), then adds one letter every `speedMs`.
// `instant` (reduce motion) shows everything at once.
// Example: useReveal(10, 20, 250, false) → 0 … then 1, 2, 3 … 10 over 200ms.
export function useReveal(total: number, speedMs: number, delayMs: number, instant: boolean) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (instant) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        setShown((n) => {
          if (n + 1 >= total) clearInterval(timer);
          return Math.min(n + 1, total);
        });
      }, speedMs);
    }, delayMs);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
    };
  }, [total, speedMs, delayMs, instant]);
  return instant ? total : shown;
}
