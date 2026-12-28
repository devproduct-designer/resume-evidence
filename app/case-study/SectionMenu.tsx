"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

// Each menu link jumps to the first section of its chapter.
// The chapter is also written on every section, as data-ch="…" (page.tsx).
const CHAPTERS = [
  { chapter: "overview", href: "#cover", label: "Overview" },
  { chapter: "problem", href: "#why", label: "Problem" },
  { chapter: "solution", href: "#how", label: "Solution" },
  { chapter: "decisions", href: "#no-score", label: "Decisions" },
  { chapter: "details", href: "#states", label: "Details" },
  { chapter: "process", href: "#iterations", label: "Process" },
  { chapter: "results", href: "#results", label: "Results" },
];

/*
  The sticky section menu. It marks the chapter you are reading (aria-current).
  It is a client component because it has to listen to scrolling in the browser.
*/
export function SectionMenu() {
  const row = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(CHAPTERS[0].chapter);

  useEffect(() => {
    const sections = [...(row.current?.closest(".cs")?.querySelectorAll<HTMLElement>("section[data-ch]") ?? [])];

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

  // On a phone the menu is wider than the screen: slide it so the current link is visible
  useEffect(() => {
    const menu = row.current;
    const link = menu?.querySelector<HTMLElement>("[aria-current]");
    if (menu && link && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = link.offsetLeft - 60;
  }, [current]);

  return (
    <nav className="toc" aria-label="Sections">
      <div className="wrap" ref={row}>
        {CHAPTERS.map(({ chapter, href, label }) => (
          <Link key={chapter} href={href} aria-current={chapter === current ? "true" : undefined}>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
