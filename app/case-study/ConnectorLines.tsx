"use client";

import { useEffect, useRef } from "react";

/*
  Draws the lines between a note and the exact place it talks about (laptops only, 901px and up).
  Lines only go straight or turn 90 degrees, and the arrowhead always stops just before the thing it points at.

  Where a line goes is written in page.tsx:
  - on a note:   data-l="target id : x% : y% : side of arrival (l r t b) : colour"
  - on a .viz:   data-c="el:from id:side > target id : x% : y% : side : colour", more than one split by "|"
                 "arc" = first card → middle label → last card
*/

type Point = [number, number];
type Box = { l: number; t: number; w: number; h: number };

const GREEN = "#0DB46B";
const GREY = "#8A908C";
const RED = "#D6453D";
const SIDES: Record<string, Point> = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] };

// A line through the points, with rounded corners
function roundedPath(points: Point[], radius = 16) {
  let d = `M${points[0]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const before = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const after = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (!before || !after) continue;
    const r = Math.min(radius, before / 2, after / 2);
    d += `L${b[0] - ((b[0] - a[0]) / before) * r} ${b[1] - ((b[1] - a[1]) / before) * r}`;
    d += `Q${b} ${b[0] + ((c[0] - b[0]) / after) * r} ${b[1] + ((c[1] - b[1]) / after) * r}`;
  }
  return `${d}L${points[points.length - 1]}`;
}

function drawOne(viz: HTMLElement) {
  const svg = viz.querySelector<SVGSVGElement>("svg.lines");
  if (!svg) return;
  svg.replaceChildren();
  const outer = viz.getBoundingClientRect();
  if (window.innerWidth <= 900 || !outer.width) return;
  const zoom = outer.width / viz.offsetWidth || 1;

  const byId = (id: string) => viz.querySelector<HTMLElement>(`#${id}`);
  const box = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { l: (r.left - outer.left) / zoom, t: (r.top - outer.top) / zoom, w: r.width / zoom, h: r.height / zoom };
  };

  const add = (parent: Element, name: string, attributes: Record<string, string | number>) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
    parent.append(el);
    return el;
  };

  // The line, its arrowhead and its round start
  const put = (points: Point[], colour = GREEN) => {
    const end = points[points.length - 1];
    const last = points[points.length - 2];
    const length = Math.hypot(end[0] - last[0], end[1] - last[1]) || 1;
    const u = [(end[0] - last[0]) / length, (end[1] - last[1]) / length];
    const wing = (side: number) => [end[0] - u[0] * 8 - u[1] * 8 * side, end[1] - u[1] * 8 + u[0] * 8 * side];
    const group = add(svg, "g", { stroke: colour });
    add(group, "path", { d: roundedPath(points) });
    add(group, "path", { d: `M${wing(1)}L${end}L${wing(-1)}` });
    add(group, "circle", { cx: points[0][0], cy: points[0][1], r: 4.5, fill: colour, stroke: "none" });
  };

  // The point the arrow stops at. 0% and 100% mean the outer edge of the card or window.
  const target = (id: string, x: string, y: string, side: string): Point | null => {
    const el = byId(id);
    if (!el) return null;
    const onEdge = +x === 0 || +x === 100;
    const inner = onEdge
      ? el.querySelector(".win, .crop")
      : (el.querySelector(".shot") ?? el.querySelector(".win > img") ?? el.querySelector(".crop"));
    const r = box(inner ?? el);
    const gap = onEdge ? 8 : 4;
    return [r.l + (r.w * +x) / 100 + SIDES[side][0] * gap, r.t + (r.h * +y) / 100 + SIDES[side][1] * gap];
  };

  // Notes beside a screenshot
  viz.querySelectorAll<HTMLElement>(".pill[data-l]").forEach((note) => {
    const [id, x, y, side, colour] = (note.dataset.l ?? "").split(":");
    const b = target(id, x, y, side);
    if (!b) return;
    const r = box(note);
    const middle = r.t + r.h / 2;
    const room = r.h / 2 - 12;

    if (side === "l" || side === "r") {
      const direction = side === "l" ? 1 : -1;
      const startY = Math.abs(b[1] - middle) < room ? b[1] : middle;
      const a: Point = [side === "l" ? r.l + r.w : r.l, startY];
      const turn = a[0] + direction * 20;
      put(startY === b[1] ? [a, b] : [a, [turn, startY], [turn, b[1]], b], colour);
      return;
    }

    // Arrives from above or below. In the verdicts picture the line runs under the label it points at.
    const a: Point = [r.l + r.w, middle];
    const lane = id === "vd" ? b[1] + 19 : middle;
    if (Math.abs(lane - middle) < room) a[1] = lane;
    put(a[1] === lane ? [a, [b[0], lane], b] : [a, [a[0] + 20, middle], [a[0] + 20, lane], [b[0], lane], b], colour);
  });

  // Lines between two cards
  (viz.dataset.c ?? "").split("|").forEach((line) => {
    if (!line) return;

    if (line.startsWith("arc")) {
      const [first, label, last] = (line === "arc" ? ["n1", "pm", "n0"] : ["n1b", "pb", "n0b"]).map(byId);
      if (!first || !label || !last) return;
      const [a, m, z] = [box(first), box(label), box(last)];
      const y = m.t + m.h / 2;
      const [x1, x2] = [a.l + a.w / 2, z.l + z.w / 2];
      put(
        [
          [x1, a.t],
          [x1, y],
          [m.l - 8, y],
        ],
        GREY,
      );
      put(
        [
          [m.l + m.w, y],
          [x2, y],
          [x2, z.t - 8],
        ],
        line === "arc" ? RED : GREEN,
      );
      return;
    }

    const [from, to] = line.split(">");
    const [, id, side] = from.split(":");
    const [targetId, x, y, arrive, colour] = to.split(":");
    const start = byId(id);
    const b = target(targetId, x, y, arrive);
    if (!start || !b) return;
    const r = box(start);

    if (side[0] === "r") {
      const isText = id === "ln"; // the marked resume line, not a card
      const a: Point = [r.l + r.w + (isText ? 6 : 0), r.t + r.h / 2];
      if (!isText && Math.abs(b[1] - a[1]) < r.h / 2 - 14) a[1] = b[1];
      const turn = (a[0] + b[0]) / 2;
      put(Math.abs(a[1] - b[1]) < 2 ? [a, b] : [a, [turn, a[1]], [turn, b[1]], b], colour);
      return;
    }

    // Leaves from the top or bottom. "The user stays in control" has two lines on each side.
    const share = id === "you" ? (side[1] === "2" ? 0.7 : 0.3) : 0.5;
    const a: Point = [r.l + r.w * share, side[0] === "t" ? r.t : r.t + r.h];
    put([a, [a[0], b[1]], b], colour);
  });
}

// Renders nothing you can see: it only fills the empty <Lines /> layers.
export function ConnectorLines() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const layouts = [...(marker.current?.closest(".cs")?.querySelectorAll<HTMLElement>(".viz") ?? [])];
    let on = true;
    const draw = () => on && layouts.forEach(drawOne);
    draw();
    document.fonts.ready.then(draw); // text can change height when the font arrives
    const observer = new ResizeObserver(draw);
    layouts.forEach((viz) => observer.observe(viz));
    window.addEventListener("resize", draw);
    return () => {
      on = false;
      observer.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, []);

  return <span ref={marker} hidden />;
}
