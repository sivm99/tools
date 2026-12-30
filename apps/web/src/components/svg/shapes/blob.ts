import { type Point, smoothPath } from "./curve";
import { loopingNoise } from "./random";
import { type Box, type Draw, ramp, type ShapeSettings } from "./scene";

/** Corners as `x-y` in thousandths of the sheet, joined by dots. */
export const writePoints = (points: readonly Point[], { width, height }: Box) =>
  points
    .map(
      ([x, y]) =>
        `${Math.round((x / width) * 1000)}-${Math.round((y / height) * 1000)}`,
    )
    .join(".");

/** Only when there is one for each corner. */
export function readPoints(
  text: string,
  count: number,
  { width, height }: Box,
) {
  const points = text.split(".").map((pair): Point => {
    const [x, y] =
      /^(\d{1,4})-(\d{1,4})$/.exec(pair)?.slice(1).map(Number) ?? [];
    return [
      ((x ?? Number.NaN) * width) / 1000,
      ((y ?? Number.NaN) * height) / 1000,
    ];
  });
  return points.length === count && points.every(([x, y]) => x >= 0 && y >= 0)
    ? points
    : null;
}

function outline(
  settings: ShapeSettings,
  box: Box,
  phase: number,
  ring: number,
): Point[] {
  const { complexity, contrast, seed, points } = settings;
  const noise = loopingNoise(seed + ring * 13, phase);
  const radius = Math.min(box.width, box.height) * 0.36;
  const wild = contrast / 100;
  const moved = readPoints(points, complexity, box);
  if (moved) return moved;
  return Array.from({ length: complexity }, (_, i): Point => {
    const angle = (i / complexity) * Math.PI * 2 - Math.PI / 2;
    const wobble = noise(i * 1.37 + 0.5, 0.5);
    const r = radius * (1 + wobble * wild * 0.85);
    return [
      box.width / 2 + r * Math.cos(angle),
      box.height / 2 + r * Math.sin(angle),
    ];
  });
}

/** One closed curve, and smaller ones inside it that slowly become another shape. */
export const drawBlob: Draw = (settings, box, phase) => {
  const { layers, complexity } = settings;
  const outer = outline(settings, box, phase, 0);
  const inner = outline({ ...settings, points: "" }, box, phase, 1);
  const cx = outer.reduce((sum, [x]) => sum + x, 0) / complexity;
  const cy = outer.reduce((sum, [, y]) => sum + y, 0) / complexity;
  const marks = Array.from({ length: layers }, (_, i) => {
    const t = i / layers;
    const size = 1 - t * 0.86;
    const ring = outer.map(([x, y], k): Point => {
      const [ix, iy] = inner[k]!;
      const bend = t * 0.6;
      return [
        cx + ((x - cx) * (1 - bend) + (ix - box.width / 2) * bend) * size,
        cy + ((y - cy) * (1 - bend) + (iy - box.height / 2) * bend) * size,
      ];
    });
    return { d: smoothPath(ring, true), color: ramp(settings, i, layers) };
  });
  return { marks, handles: outer };
};
