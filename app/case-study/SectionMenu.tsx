"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Each link jumps to the first section of its chapter.
// The chapter is also written on every section, as data-ch="…" (page.tsx).
// icon = the drawing used on phones, where only the current name is shown.
const CHAPTERS = [
  {
    chapter: "ov",
    href: "#hero",
    label: "Overview",
    icon: "M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM12 16v4",
  },
  {
    chapter: "pb",
    href: "#problem",
    label: "Problem",
    icon: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.5v4M12 15.6v.1",
  },
  {
    chapter: "so",
    href: "#how",
    label: "Solution",
    icon: "M9 18h6M10 21h4M8.5 15c-1.6-1-2.5-2.700-2.500-4.500a6 6 0 0 1 12 0c0 1.800-.9 3.500-2.500 4.500z",
  },
  { chapter: "de", href: "#d1", label: "Decisions", icon: "M6 4v16M6 6h10l-2.500 3L16 12H6" },
  { chapter: "ds", href: "#craft", label: "Design system", icon: "M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z" },
  { chapter: "st", href: "#edge", label: "AI states", icon: "M4 6h16v12H4zM4 10h16M8 14h4" },
  { chapter: "it", href: "#process", label: "Iterations", icon: "M19 12a7 7 0 1 1-2-4.900M19 4v4h-4" },
  {
    chapter: "ai",
    href: "#ai",
    label: "Working with AI",
    icon: "M12 4l1.800 5.200L19 11l-5.200 1.800L12 18l-1.800-5.200L5 11l5.200-1.800z",
  },
  { chapter: "re", href: "#results", label: "Results", icon: "M5 20V11M12 20V5M19 20v-6" },
];

/*
  Laptops: thin lines on the left edge, one per chapter. Hover or keyboard focus shows all the names.
  Phones: a small bar with icons at the bottom. It slides sideways, and a soft fade shows that there is more.
  It marks the chapter you are reading (aria-current), so it has to listen to scrolling in the browser.
*/
export function SectionMenu() {
  const menu = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(CHAPTERS[0].chapter);
  const [more, setMore] = useState(""); // "l" and "r": on which side there is more to slide to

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

  // Phones: keep the current link in the middle of the bar
  useEffect(() => {
    const row = menu.current;
    const link = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && link) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
  }, [current]);

  // Phones: where to show the fade
  useEffect(() => {
    const row = menu.current;
    if (!row) return;
    const check = () =>
      setMore((row.scrollLeft > 4 ? "l" : "") + (row.scrollLeft + row.clientWidth < row.scrollWidth - 4 ? "r" : ""));
    const observer = new ResizeObserver(check);
    observer.observe(row);
    row.addEventListener("scroll", check, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", check);
    };
  }, []);

  return (
    <div className="dock" data-more={more}>
      <nav ref={menu} aria-label="Sections">
        {CHAPTERS.map(({ chapter, href, label, icon }) => (
          <Link key={chapter} href={href} aria-current={chapter === current ? "true" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
