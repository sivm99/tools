import { num } from "./node";

export type Grid = (x: number, y: number) => boolean;
type Point = [x: number, y: number];

/** Right, down, left, up. Walking an edge, the dark module is on the right-hand side. */
const STEP: readonly Point[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/** Which edges leave each grid corner, as a bit per direction. */
function edges(size: number, on: Grid) {
  const side = size + 1;
  const out = new Uint8Array(side * side);
  const add = (x: number, y: number, direction: number) => {
    out[y * side + x]! |= 1 << direction;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) add(x, y, 0);
      if (!on(x + 1, y)) add(x + 1, y, 1);
      if (!on(x, y + 1)) add(x + 1, y + 1, 2);
      if (!on(x - 1, y)) add(x, y + 1, 3);
    }
  return out;
}

type Corner = { at: Point; from: number; to: number };

/**
 * The outlines of every dark area, holes included, as corners only. Where two modules touch at a
 * point, `join` keeps them in one outline and otherwise each gets its own.
 */
function trace(size: number, on: Grid, join: boolean) {
  const side = size + 1;
  const out = edges(size, on);
  const left = out.slice();
  const turns = join ? [3, 0, 1] : [1, 0, 3];
  const loops: Corner[][] = [];
  for (let start = 0; start < out.length; start++)
    while (left[start]) {
      const corners: Corner[] = [];
      const first = 31 - Math.clz32(left[start]!);
      let at = start;
      let from = first;
      do {
        left[at]! &= ~(1 << from);
        at += STEP[from]![0] + STEP[from]![1] * side;
        const to = turns
          .map((turn) => (from + turn) % 4)
          .find((direction) => out[at]! & (1 << direction))!;
        if (to !== from)
          corners.push({ at: [at % side, Math.floor(at / side)], from, to });
        from = to;
      } while (at !== start || from !== first);
      loops.push(corners);
    }
  return loops;
}

/** `outer` rounds corners that stick out, `inner` fills the ones that fold in. */
export function outlinePath(
  size: number,
  on: Grid,
  { outer, inner, join }: { outer: number; inner: number; join: boolean },
) {
  return trace(size, on, join)
    .map((corners) => {
      const points = corners.map(({ at: [x, y], from, to }) => {
        const convex = (from + 1) % 4 === to;
        const r = convex ? outer : inner;
        const [fx, fy] = STEP[from]!;
        const [tx, ty] = STEP[to]!;
        const enter = `${num(x - fx * r)} ${num(y - fy * r)}`;
        return r
          ? `${enter}a${r} ${r} 0 0 ${convex ? 1 : 0} ${num((fx + tx) * r)} ${num((fy + ty) * r)}`
          : enter;
      });
      return `M${points.join("L")}z`;
    })
    .join("");
}
