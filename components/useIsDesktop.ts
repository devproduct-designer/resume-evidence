import { useSyncExternalStore } from "react";

/*
  true when the screen is at least 1024px wide (Tailwind "lg").
  S4 uses it to pick ONE layout: two columns (desktop) or chat + board sheet (mobile).
  Rendering only one keeps every id on the page unique.

  New concept: useSyncExternalStore lets React read something outside React
  (here: the screen width) and re-render when it changes.
  Example: rotate a tablet from portrait to landscape → the layout switches.
*/
const QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const list = window.matchMedia(QUERY);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

export function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true, // on the server: assume desktop (S4 is never server-rendered anyway)
  );
}
