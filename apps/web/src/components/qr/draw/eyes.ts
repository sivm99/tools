import { num } from "./node";
import type { BallStyle, EyeStyle } from "./style";

type Radii = [tl: number, tr: number, br: number, bl: number];

/** A box with its own radius for every corner. */
export function boxPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radii: Radii | number,
) {
  const [tl, tr, br, bl] =
    typeof radii === "number" ? [radii, radii, radii, radii] : radii;
  const arc = (r: number, dx: number, dy: number) =>
    r ? `a${num(r)} ${num(r)} 0 0 1 ${num(dx)} ${num(dy)}` : "";
  return [
    `M${num(x + tl)} ${num(y)}`,
    `h${num(width - tl - tr)}${arc(tr, tr, tr)}`,
    `v${num(height - tr - br)}${arc(br, -br, br)}`,
    `h${num(br + bl - width)}${arc(bl, -bl, -bl)}`,
    `v${num(bl + tl - height)}${arc(tl, tl, -tl)}z`,
  ].join("");
}

function cutPath(x: number, y: number, size: number, cut: number) {
  const straight = num(size - 2 * cut);
  return `M${num(x + cut)} ${y}h${straight}l${cut} ${cut}v${straight}l${-cut} ${cut}h${-straight}l${-cut} ${-cut}v${-straight}z`;
}

const at = (size: number) =>
  [
    [0, 0],
    [size - 7, 0],
    [0, size - 7],
  ] as const;

/** A leaf keeps the corner that points at the middle of the code sharp. */
const leaf = (r: number, eye: number): Radii =>
  [
    [r, r, 0, r],
    [r, r, r, 0],
    [r, 0, r, r],
  ][eye] as Radii;

/** The three rings. Fill with evenodd: the second box of each is its hole. */
export const eyePath = (style: EyeStyle, size: number) =>
  at(size)
    .map(([x, y], i) => {
      const ring = (outer: Radii | number, inner: Radii | number) =>
        boxPath(x, y, 7, 7, outer) + boxPath(x + 1, y + 1, 5, 5, inner);
      switch (style) {
        case "square":
          return ring(0, 0);
        case "rounded":
          return ring(2.1, 1.2);
        case "circle":
          return ring(3.5, 2.5);
        case "leaf":
          return ring(leaf(2.6, i), leaf(1.7, i));
        case "cut":
          return cutPath(x, y, 7, 1.6) + cutPath(x + 1, y + 1, 5, 1.1);
      }
    })
    .join("");

export const ballPath = (style: BallStyle, size: number) =>
  at(size)
    .map(([ex, ey], i) => {
      const [x, y] = [ex + 2, ey + 2];
      switch (style) {
        case "square":
          return boxPath(x, y, 3, 3, 0);
        case "rounded":
          return boxPath(x, y, 3, 3, 0.9);
        case "circle":
          return boxPath(x, y, 3, 3, 1.5);
        case "leaf":
          return boxPath(x, y, 3, 3, leaf(1.3, i));
        case "cut":
          return cutPath(x, y, 3, 0.8);
      }
    })
    .join("");
