import { type KeyboardEvent, type PointerEvent, useRef } from "react";

import { fitWidth } from "@/components/workbench/stage";

import { SVG_NS } from "../xml";
import { readPoints, writePoints } from "./blob";
import type { Point } from "./curve";
import { draw } from "./draw";
import { markAttrs, readSize, type Scene, type ShapeSettings } from "./scene";

const LOOP = 28_000;
const FRAME = 1000 / 31;

function paint(area: HTMLElement, { marks, handles, width, height }: Scene) {
  const group = area.querySelector("g")!;
  if (group.childElementCount !== marks.length)
    group.replaceChildren(
      ...marks.map(() => document.createElementNS(SVG_NS, "path")),
    );
  for (const [i, mark] of marks.entries()) {
    const path = group.children[i]!;
    const attrs = markAttrs(mark);
    if (!mark.line)
      for (const name of ["stroke", "stroke-width"]) path.removeAttribute(name);
    for (const [name, value] of Object.entries(attrs))
      if (path.getAttribute(name) !== value) path.setAttribute(name, value);
  }
  for (const [i, grip] of area
    .querySelectorAll<HTMLElement>("[data-grab]")
    .entries()) {
    const [x, y] = handles?.[i] ?? [0, 0];
    grip.style.left = `${(x / width) * 100}%`;
    grip.style.top = `${(y / height) * 100}%`;
  }
}

const STEPS: Record<string, Point> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The drawing itself, slowly changing shape. A blob's corners can be dragged or moved with the arrow keys. */
export function ShapeCanvas({
  settings,
  move,
  onPoints,
}: {
  settings: ShapeSettings;
  move: boolean;
  onPoints: (points: string) => void;
}) {
  const shown = useRef<readonly Point[]>([]);
  const box = readSize(settings.size);

  const animate = (area: HTMLElement | null) => {
    if (!area) return;
    const still =
      !move || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let request = 0;
    let last = 0;
    const frame = (now: number) => {
      if (!still) request = requestAnimationFrame(frame);
      if (now - last < FRAME) return;
      last = now;
      const scene = draw(settings, still ? 0 : (now % LOOP) / LOOP);
      shown.current = scene.handles ?? [];
      paint(area, scene);
    };
    frame(performance.now());
    return () => cancelAnimationFrame(request);
  };

  const place = (i: number, x: number, y: number) => {
    const points = readPoints(settings.points, settings.complexity, box) ?? [
      ...shown.current,
    ];
    const inside = (v: number, max: number) => Math.min(max, Math.max(0, v));
    onPoints(
      writePoints(
        points.with(i, [inside(x, box.width), inside(y, box.height)]),
        box,
      ),
    );
  };
  const drag = (e: PointerEvent<HTMLElement>, i: number) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const area = e.currentTarget.parentElement!.getBoundingClientRect();
    place(
      i,
      ((e.clientX - area.left) / area.width) * box.width,
      ((e.clientY - area.top) / area.height) * box.height,
    );
  };
  const nudge = (e: KeyboardEvent, i: number) => {
    const step = STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    const reach = box.width * (e.shiftKey ? 0.05 : 0.01);
    const [x, y] = shown.current[i]!;
    place(i, x + step[0] * reach, y + step[1] * reach);
  };

  return (
    <div
      ref={animate}
      className="relative"
      style={{
        aspectRatio: `${box.width} / ${box.height}`,
        width: fitWidth(box.width, box.height, "66dvh"),
      }}
    >
      <svg
        role="img"
        aria-label={`A ${settings.kind} drawing`}
        viewBox={`0 0 ${box.width} ${box.height}`}
        className="checker block size-full"
      >
        {settings.solid && (
          <rect width="100%" height="100%" fill={settings.paper} />
        )}
        <g />
      </svg>
      {settings.kind === "blob" &&
        Array.from({ length: settings.complexity }, (_, i) => (
          <button
            key={i}
            type="button"
            data-grab
            aria-label={`Corner ${i + 1}: drag, or use the arrow keys`}
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => drag(e, i)}
            onKeyDown={(e) => nudge(e, i)}
            className="group/grip absolute grid size-10 -translate-1/2 scale-(--unzoom) cursor-move touch-none place-items-center rounded-full"
          >
            <span className="size-3 rounded-full border-2 border-black/70 bg-white shadow transition-transform group-hover/grip:scale-150 group-active/grip:scale-150" />
          </button>
        ))}
    </div>
  );
}
