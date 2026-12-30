import { hasInside, type Shape } from "$/lib/draw";

import { colorOf, tintOf } from "./colors";

const THICK = { s: 2, m: 3.5, l: 6, xl: 10 } as const;
export const inkWidth = (s: Pick<Shape, "kind" | "size">) =>
  s.kind === "marker" ? THICK[s.size] * 6 : THICK[s.size];
/** What is under a marker line shows through. */
export const MARKER = 0.4;

export function dashes(s: Pick<Shape, "kind" | "size" | "line">) {
  const width = inkWidth(s);
  if (s.kind === "marker") return undefined;
  if (s.line === "dashed") return `${width * 3} ${width * 2.6}`;
  return s.line === "dotted" ? `0.1 ${width * 2.2}` : undefined;
}

type Corner = readonly [number, number];
const corners = (points: readonly Corner[], w: number, h: number) =>
  `M${points.map(([x, y]) => `${x * w} ${y * h}`).join("L")}Z`;

const CORNERS: Partial<Record<Shape["kind"], readonly Corner[]>> = {
  diamond: [
    [0.5, 0],
    [1, 0.5],
    [0.5, 1],
    [0, 0.5],
  ],
  triangle: [
    [0.5, 0],
    [1, 1],
    [0, 1],
  ],
  hexagon: [
    [0.25, 0],
    [0.75, 0],
    [1, 0.5],
    [0.75, 1],
    [0.25, 1],
    [0, 0.5],
  ],
  star: Array.from({ length: 10 }, (_, i): Corner => {
    const r = i % 2 === 0 ? 0.5 : 0.21;
    const turn = (i * Math.PI) / 5 - Math.PI / 2;
    return [0.5 + r * Math.cos(turn), 0.5 + r * Math.sin(turn)];
  }),
};

export function linePath(n: readonly number[]) {
  if (n.length < 4) return `M${n[0] ?? 0} ${n[1] ?? 0}h0.01`;
  let d = `M${n[0]} ${n[1]}`;
  // bending through the middle of each step makes a shaky hand look smooth
  for (let i = 2; i + 3 < n.length; i += 2)
    d += `Q${n[i]} ${n[i + 1]} ${(n[i]! + n[i + 2]!) / 2} ${(n[i + 1]! + n[i + 3]!) / 2}`;
  return `${d}L${n.at(-2)} ${n.at(-1)}`;
}

export function fillOf({
  kind,
  fill,
  color,
}: Pick<Shape, "kind" | "fill" | "color">) {
  if (!hasInside(kind)) return "none";
  if (fill === "solid" || kind === "sticky") return colorOf(color);
  return fill === "light" ? tintOf(color) : "none";
}

const headOf = ({ w, h, size }: Pick<Shape, "w" | "h" | "size">) => {
  const head = Math.min(10 + THICK[size] * 2.6, Math.hypot(w, h) * 0.6);
  const turn = Math.atan2(h, w);
  const tip = (by: number) =>
    `${w - head * Math.cos(turn + by)} ${h - head * Math.sin(turn + by)}`;
  return `M${tip(0.5)}L${w} ${h}L${tip(-0.5)}`;
};
/** The point of a dashed arrow, drawn again without gaps: a broken point reads as noise. */
export const wholeHead = (s: Shape) =>
  s.kind === "arrow" && s.line !== "solid" ? headOf(s) : null;

/** Thick strokes, selection rings and shadows end within this. */
const EDGE = 40;
/** A name of 24 letters. */
const NAME_TAG = 240;
/**
 * A clear shadow as wide as all that is drawn outside the shape's own box. Safari wipes only that
 * box and its shadow when a shape is removed, and would leave the rest on the page.
 */
export function wipeArea({ w, h }: Pick<Shape, "w" | "h">, named: boolean) {
  // a line drawn to the left or upwards lies outside its box altogether
  const back = Math.max(0, -w, -h);
  return `0 0 0 ${back + (named ? NAME_TAG : EDGE)}px transparent`;
}

/** The outline, counted from the shape's own corner. */
export function shapePath({ kind, w, h, size, path }: Shape): string {
  switch (kind) {
    case "box":
    case "sticky": {
      const r = Math.min(kind === "box" ? 16 : 4, w / 2, h / 2);
      return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
    }
    case "oval":
      return `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 1 0 ${h / 2}Z`;
    case "line":
      return `M0 0L${w} ${h}`;
    case "arrow":
      return `M0 0L${w} ${h}${headOf({ w, h, size })}`;
    case "pen":
    case "marker":
      return linePath(path.split(" ").map(Number));
    case "text":
      return "";
    default:
      return corners(CORNERS[kind]!, w, h);
  }
}

const TEXT = { s: 16, m: 22, l: 36, xl: 56 } as const;
export const textSize = (size: Shape["size"]) => TEXT[size];
export const isHeading = (s: Pick<Shape, "size">) =>
  s.size === "l" || s.size === "xl";
/** The same weights on the page and in exports. */
export const textWeight = (s: Pick<Shape, "kind" | "size">) =>
  isHeading(s) ? 750 : s.kind === "text" ? 500 : 600;
