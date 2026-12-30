import type { Shape } from "$/lib/draw";

export type Grip = "nw" | "ne" | "sw" | "se" | "start" | "end";
const LEAST = 24;

/** The shape after one of its grips was pulled to a point. */
export function pulled(
  s: Shape,
  grip: Grip,
  x: number,
  y: number,
): Partial<Shape> {
  const p = { x: Math.round(x), y: Math.round(y) };
  if (grip === "end") return { w: p.x - s.x, h: p.y - s.y };
  if (grip === "start") return { ...p, w: s.x + s.w - p.x, h: s.y + s.h - p.y };
  const right = s.x + s.w;
  const bottom = s.y + s.h;
  const west = grip.endsWith("w");
  const north = grip.startsWith("n");
  const w = Math.max(LEAST, west ? right - p.x : p.x - s.x);
  const h = Math.max(LEAST, north ? bottom - p.y : p.y - s.y);
  return { w, h, x: west ? right - w : s.x, y: north ? bottom - h : s.y };
}
