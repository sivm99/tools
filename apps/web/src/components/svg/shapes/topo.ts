import { type Point, smoothPath } from "./curve";
import { type Field, loopingNoise } from "./random";
import { type Draw, ramp } from "./scene";

type Grid = {
  columns: number;
  rows: number;
  step: number;
  at: (x: number, y: number) => number;
};

function sample(
  field: Field,
  width: number,
  height: number,
  cells: number,
): Grid {
  const step = Math.max(width, height) / cells;
  const [columns, rows] = [
    Math.ceil(width / step) + 2,
    Math.ceil(height / step) + 2,
  ];
  const values = new Float32Array((columns + 1) * (rows + 1));
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x <= columns; x++)
      values[y * (columns + 1) + x] = field(x / cells, y / cells);
  return { columns, rows, step, at: (x, y) => values[y * (columns + 1) + x]! };
}

/** Which cell edges the line crosses, by which corners are above it: top 0, right 1, bottom 2, left 3. */
const CROSSINGS: [number, number][][] = [
  [],
  [[3, 2]],
  [[2, 1]],
  [[3, 1]],
  [[0, 1]],
  [
    [0, 3],
    [2, 1],
  ],
  [[0, 2]],
  [[0, 3]],
  [[0, 3]],
  [[0, 2]],
  [
    [0, 1],
    [3, 2],
  ],
  [[0, 1]],
  [[3, 1]],
  [[2, 1]],
  [[3, 2]],
  [],
];

/** The lines where the field equals `level`, joined end to end (marching squares). */
export function contour(
  { columns, rows, step, at }: Grid,
  level: number,
): Point[][] {
  const links = new Map<number, number[]>();
  const places = new Map<number, Point>();
  const cross = (x: number, y: number, side: number) => {
    const across = side === 0 || side === 2;
    const [ex, ey] = [x + (side === 1 ? 1 : 0), y + (side === 2 ? 1 : 0)];
    const key = (ey * (columns + 2) + ex) * 2 + (across ? 0 : 1);
    if (!places.has(key)) {
      const [a, b] = [at(ex, ey), across ? at(ex + 1, ey) : at(ex, ey + 1)];
      const t = (level - a) / (b - a);
      places.set(key, [
        (ex + (across ? t : 0) - 0.5) * step,
        (ey + (across ? 0 : t) - 0.5) * step,
      ]);
    }
    return key;
  };
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const above = (dx: number, dy: number) =>
        at(x + dx, y + dy) > level ? 1 : 0;
      const corners =
        above(0, 1) + above(1, 1) * 2 + above(1, 0) * 4 + above(0, 0) * 8;
      for (const [from, to] of CROSSINGS[corners]!) {
        const [a, b] = [cross(x, y, from), cross(x, y, to)];
        links.set(a, [...(links.get(a) ?? []), b]);
        links.set(b, [...(links.get(b) ?? []), a]);
      }
    }
  const seen = new Set<number>();
  const follow = (start: number) => {
    const line: number[] = [];
    for (let key: number | undefined = start; key !== undefined;) {
      seen.add(key);
      line.push(key);
      key = links.get(key)!.find((next) => !seen.has(next));
    }
    return line.map((key) => places.get(key)!);
  };
  const ends = [...links]
    .filter(([, next]) => next.length === 1)
    .map(([key]) => key);
  return [...ends, ...links.keys()]
    .filter((key) => !seen.has(key))
    .flatMap((key) => (seen.has(key) ? [] : [follow(key)]));
}

const same = (a: Point, b: Point, reach: number) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]) < reach;

/** Half the points draw the same curve once it is smoothed. */
function toPath(line: Point[], step: number) {
  const closed = line.length > 5 && same(line[0]!, line.at(-1)!, step * 1.5);
  if (line.length < 4) return "";
  const fewer = line.filter(
    (_, i) => i % 2 === 0 || (!closed && i === line.length - 1),
  );
  return smoothPath(fewer, closed);
}

/** Height lines, like a hiking map. */
export const drawTopo: Draw = (settings, { width, height }, phase) => {
  const { complexity, contrast, layers, seed } = settings;
  const noise = loopingNoise(seed, phase);
  const fine = loopingNoise(seed + 3, phase);
  const zoom = 0.8 + complexity * 0.32;
  const rough = contrast / 180;
  const grid = sample(
    (x, y) =>
      noise(x * zoom + 0.3, y * zoom + 0.8) +
      fine(x * zoom * 2.1, y * zoom * 2.1) * rough,
    width,
    height,
    30 + complexity * 3,
  );
  const levels = layers + 3;
  const marks = Array.from({ length: levels }, (_, i) => ({
    d: contour(grid, ((i + 0.5) / levels) * 1.5 - 0.75)
      .map((line) => toPath(line, grid.step))
      .join(""),
    color: ramp(settings, i, levels),
    line: Math.max(1, Math.round(Math.max(width, height) / 540)),
  }));
  return { marks };
};
