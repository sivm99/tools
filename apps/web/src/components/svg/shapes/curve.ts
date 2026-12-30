export type Point = readonly [x: number, y: number];

const n = (value: number) => String(Math.round(value * 10) / 10);

/** Numbers one after another in as few characters as a path allows. */
const join = (values: number[]) =>
  values
    .map(n)
    .reduce((text, v) => text + (text && v[0] !== "-" ? " " : "") + v, "");

/**
 * A smooth line through every point (Catmull-Rom, written as Béziers). `closed` joins the ends.
 * Relative commands, from rounded points, so it stays short without drifting.
 */
export function smoothPath(
  points: readonly Point[],
  closed: boolean,
  start = "M",
) {
  const at = (i: number) =>
    points[
      closed
        ? (i + points.length) % points.length
        : Math.min(points.length - 1, Math.max(0, i))
    ]!;
  const count = closed ? points.length : points.length - 1;
  const round = (v: number) => Math.round(v * 10) / 10;
  const [x0, y0] = at(0);
  let path = `${start}${join([x0, y0])}`;
  for (let i = 0; i < count; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const [ox, oy] = [round(p1[0]), round(p1[1])];
    path += `c${join([
      p1[0] + (p2[0] - p0[0]) / 6 - ox,
      p1[1] + (p2[1] - p0[1]) / 6 - oy,
      p2[0] - (p3[0] - p1[0]) / 6 - ox,
      p2[1] - (p3[1] - p1[1]) / 6 - oy,
      round(p2[0]) - ox,
      round(p2[1]) - oy,
    ])}`;
  }
  return closed ? `${path}z` : path;
}

export const polygonPath = (points: readonly Point[]) =>
  `M${points.map(([x, y]) => join([x, y])).join("L")}z`;

export const dotPath = (points: readonly Point[]) =>
  points.map(([x, y]) => `M${join([x, y])}h0`).join("");

export const linePath = (line: string, ...ends: number[][]) =>
  `${line}L${ends.map(join).join("L")}z`;
