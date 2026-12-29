"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Each link jumps to the first section of its chapter.
// The chapter is also written on every section, as data-ch="…" (page.tsx).
const CHAPTERS = [
  { chapter: "ov", href: "#hero", label: "Overview" },
  { chapter: "pb", href: "#problem", label: "Problem" },
  { chapter: "so", href: "#how", label: "Solution" },
  { chapter: "de", href: "#d1", label: "Decisions" },
  { chapter: "ds", href: "#craft", label: "Design system" },
  { chapter: "st", href: "#edge", label: "AI states" },
  { chapter: "it", href: "#process", label: "Iterations" },
  { chapter: "ai", href: "#ai", label: "Working with AI" },
  { chapter: "re", href: "#results", label: "Results" },
];

/*
  Thin lines on the left edge, one per chapter. The green one is the chapter you are reading (aria-current).
  Laptops: hover or keyboard focus shows the names.
  Phones: there is no hover, so a tap on the lines opens the names. It closes after a choice, a tap outside,
  Escape, or when you scroll on.
*/
export function SectionMenu() {
  const menu = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(CHAPTERS[0].chapter);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sections = [...(menu.current?.closest(".cs")?.querySelectorAll<HTMLElement>("section[data-ch]") ?? [])];

    // The current section = the last one whose top is above 35% of the window height
    const update = () => {
      const passed = sections.filter((section) => section.getBoundingClientRect().top < window.innerHeight * 0.35);
      setCurrent((passed.at(-1) ?? sections[0])?.dataset.ch ?? CHAPTERS[0].chapter);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    // Runs when you leave the page, and also when Next.js only hides it in the background
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const startY = window.scrollY;
    const close = () => setOpen(false);
    const onPointer = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 60) close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  return (
    <div className="dock" ref={menu} data-open={open}>
      {/* Phones only (case-study.css): an invisible, easy-to-hit area over the lines */}
      <button
        type="button"
        className="dt"
        aria-expanded={open}
        aria-label="Show the sections"
        onClick={() => setOpen(true)}
      />
      <nav aria-label="Sections">
        {CHAPTERS.map(({ chapter, href, label }) => (
          <Link
            key={chapter}
            href={href}
            aria-current={chapter === current ? "true" : undefined}
            onClick={() => setOpen(false)}
          >
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
