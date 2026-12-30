import type { SvgNode } from "./node";
import type { QrDrawing } from "./qr-svg";

/** Just enough of an SVG renderer to look at our own drawings: filled paths, translate, no strokes. */
type Point = [x: number, y: number];

function arc(from: Point, to: Point, r0: number, large: number, sweep: number) {
  const [dx, dy] = [(from[0] - to[0]) / 2, (from[1] - to[1]) / 2];
  const half = Math.hypot(dx, dy);
  const r = Math.max(r0, half);
  const k =
    (large === sweep ? -1 : 1) *
    Math.sqrt(Math.max(0, r * r - half * half)) *
    (half ? 1 / half : 0);
  const cx = (from[0] + to[0]) / 2 + k * dy;
  const cy = (from[1] + to[1]) / 2 - k * dx;
  const a = Math.atan2(from[1] - cy, from[0] - cx);
  let turn = Math.atan2(to[1] - cy, to[0] - cx) - a;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;
  return Array.from({ length: 8 }, (_, i): Point => {
    const t = a + (turn * (i + 1)) / 8;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  });
}

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)/g;

export function flatten(d: string): Point[][] {
  const loops: Point[][] = [];
  let at: Point = [0, 0];
  for (const [, op = "", rest = ""] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (rest.match(NUMBER) ?? []).map(Number);
    const relative = op === op.toLowerCase();
    const [ox, oy] = [relative ? at[0] : 0, relative ? at[1] : 0];
    const size = { m: 2, l: 2, h: 1, v: 1, a: 7, z: 0 }[op.toLowerCase()];
    if (size === undefined) throw new Error(`Unknown command ${op}`);
    if (size && n.length !== size && size !== 2)
      throw new Error(`Bad ${op}: ${rest}`);
    if (op === "M" || op === "m") loops.push([]);
    const loop = loops.at(-1)!;
    const go = (...points: Point[]) => {
      loop.push(...points);
      at = points.at(-1)!;
    };
    switch (op.toLowerCase()) {
      case "m":
      case "l":
        for (let i = 0; i < n.length; i += 2)
          go(
            relative ? [at[0] + n[i]!, at[1] + n[i + 1]!] : [n[i]!, n[i + 1]!],
          );
        break;
      case "h":
        go([ox + n[0]!, at[1]]);
        break;
      case "v":
        go([at[0], oy + n[0]!]);
        break;
      case "a":
        go(...arc(at, [ox + n[5]!, oy + n[6]!], n[0]!, n[3]!, n[4]!));
        break;
      case "z":
        at = loop[0]!;
        break;
    }
  }
  return loops;
}

const isDark = (colour: string) => {
  const value = Number.parseInt(colour.slice(1), 16);
  return ((value >> 16) + ((value >> 8) & 255) + (value & 255)) / 3 < 128;
};

export function rasterise(
  { root, width, height }: QrDrawing,
  pixelsPerModule: number,
) {
  const scale = pixelsPerModule * 3;
  const [w, h] = [Math.ceil(width * scale), Math.ceil(height * scale)];
  const pixels = new Uint8ClampedArray(w * h * 4).fill(255);

  function fill(d: string, dark: boolean, evenodd: boolean, [tx, ty]: Point) {
    const rows: [x: number, wind: number][][] = Array.from(
      { length: h },
      () => [],
    );
    for (const loop of flatten(d))
      for (const [i, [x1, y1]] of loop.entries()) {
        const [x2, y2] = loop[(i + 1) % loop.length]!;
        const row = (y: number) =>
          Math.max(0, Math.ceil((y + ty) * scale - 0.5));
        const last = Math.min(h, row(Math.max(y1, y2)));
        for (let r = row(Math.min(y1, y2)); r < last; r++) {
          const y = (r + 0.5) / scale - ty;
          rows[r]!.push([
            x1 + ((y - y1) / (y2 - y1)) * (x2 - x1),
            y2 > y1 ? 1 : -1,
          ]);
        }
      }
    for (const [row, hits] of rows.entries()) {
      hits.sort((a, b) => a[0] - b[0]);
      let wind = 0;
      for (const [i, [x, turn]] of hits.entries()) {
        wind += evenodd ? 1 : turn;
        if (evenodd ? wind % 2 === 0 : wind === 0) continue;
        const end = hits[i + 1]?.[0] ?? x;
        const from = Math.max(0, Math.ceil((x + tx) * scale - 0.5));
        const to = Math.min(w, Math.ceil((end + tx) * scale - 0.5));
        for (let column = from; column < to; column++)
          pixels.fill(
            dark ? 0 : 255,
            (row * w + column) * 4,
            (row * w + column) * 4 + 3,
          );
      }
    }
  }

  function draw(item: SvgNode | string, offset: Point) {
    if (typeof item === "string" || item.tag === "defs") return;
    const { d, fill: paint, transform, fillRule } = item.attrs;
    const moved = /^translate\((\S+) (\S+)\)$/.exec(String(transform ?? ""));
    const at: Point = moved ? [+moved[1]!, +moved[2]!] : offset;
    if (item.tag === "path" && paint !== "none")
      fill(
        String(d),
        String(paint).startsWith("url") || isDark(String(paint)),
        fillRule === "evenodd",
        at,
      );
    for (const child of item.children ?? []) draw(child, at);
  }
  draw(root, [0, 0]);
  return soften(pixels, w, h);
}

/** Averages 3 × 3 pixels into one, which gives the grey edges a real renderer would. */
function soften(sharp: Uint8ClampedArray, w: number, h: number) {
  const [width, height] = [Math.floor(w / 3), Math.floor(h / 3)];
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let i = 0; i < width * height; i++) {
    const [x, y] = [(i % width) * 3, Math.floor(i / width) * 3];
    let sum = 0;
    for (let k = 0; k < 9; k++)
      sum += sharp[((y + Math.floor(k / 3)) * w + x + (k % 3)) * 4]!;
    pixels.fill(sum / 9, i * 4, i * 4 + 3);
  }
  return { pixels, width, height };
}
