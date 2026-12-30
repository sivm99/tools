import { hash } from "./maths";

type Point = [number, number];
export type Stroke = {
  d: string;
  /** Who holds the pen: two people draw on the same page. */
  hand: 0 | 1;
  from: number;
  lasts: number;
  thin?: boolean;
};

const path = (points: Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

/** A straight line as a hand makes it: a slow bow and a small tremble. */
function line([x1, y1]: Point, [x2, y2]: Point, seed: number): Point[] {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const bow = (hash(seed) - 0.5) * Math.min(7, length * 0.06);
  const steps = Math.max(4, Math.round(length / 7));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps;
    const off = Math.sin(k * Math.PI) * bow + (hash(seed * 7 + i) - 0.5) * 0.9;
    return [
      x1 + (x2 - x1) * k - ((y2 - y1) / length) * off,
      y1 + (y2 - y1) * k + ((x2 - x1) / length) * off,
    ];
  });
}

/** Goes a little past where it started, as everyone does. */
const box = (x: number, y: number, w: number, h: number, seed: number) =>
  path([
    ...line([x - 2, y + 1], [x + w, y - 1], seed),
    ...line([x + w, y - 1], [x + w + 1, y + h], seed + 1),
    ...line([x + w + 1, y + h], [x, y + h + 1], seed + 2),
    ...line([x, y + h + 1], [x + 1, y - 5], seed + 3),
  ]);

const oval = (x: number, y: number, rx: number, ry: number) =>
  path(
    Array.from({ length: 49 }, (_, i) => {
      const a = -2 + (i / 44) * Math.PI * 2;
      const drift = 1 + i * 0.0014;
      return [x + Math.cos(a) * rx * drift, y + Math.sin(a) * ry * drift];
    }),
  );

/** Joined-up writing nobody can read, with a gap after every word. */
function words(x: number, y: number, w: number, seed: number) {
  const parts: Point[][] = [[]];
  let rest = 14 + hash(seed) * 16;
  for (let k = 0; k < w; k += 0.7) {
    if (k > rest) {
      k += 5;
      rest = k + 12 + hash(seed + k) * 18;
      parts.push([]);
    }
    const letter = hash(Math.floor(k / 5.5) + seed);
    const tall = letter > 0.72 ? 7 : 2.6 + letter * 1.6;
    parts
      .at(-1)!
      .push([
        x + k + Math.cos(k * 1.14) * 1.9,
        y + 2 - tall + Math.sin(k * 1.14) * tall,
      ]);
  }
  return parts
    .filter((part) => part.length > 1)
    .map(path)
    .join("");
}

const arrow = (from: Point, to: Point, seed: number) => {
  const [x, y] = to;
  const angle = Math.atan2(y - from[1], x - from[0]);
  const barb = (turn: number): Point => [
    x - Math.cos(angle + turn) * 10,
    y - Math.sin(angle + turn) * 10,
  ];
  return path([...line(from, to, seed), barb(0.5), to, barb(-0.5)]);
};

export const STROKES: Stroke[] = [
  { hand: 0, from: 0.2, lasts: 1.1, d: box(182, 22, 116, 42, 3) },
  { hand: 0, from: 1.4, lasts: 0.8, thin: true, d: words(202, 45, 72, 5) },
  { hand: 0, from: 2.4, lasts: 0.5, d: arrow([206, 68], [118, 118], 9) },
  { hand: 0, from: 3, lasts: 1, d: box(40, 122, 118, 46, 21) },
  { hand: 0, from: 4.1, lasts: 0.8, thin: true, d: words(58, 147, 80, 44) },
  {
    hand: 0,
    from: 5.1,
    lasts: 0.4,
    thin: true,
    d: path(line([56, 158], [128, 156], 71)),
  },
  { hand: 1, from: 1.6, lasts: 0.5, d: arrow([276, 68], [366, 116], 13) },
  { hand: 1, from: 2.2, lasts: 1.1, d: oval(388, 145, 56, 27) },
  { hand: 1, from: 3.4, lasts: 0.7, thin: true, d: words(360, 148, 52, 60) },
  { hand: 1, from: 4.3, lasts: 0.4, d: arrow([242, 68], [242, 116], 17) },
  { hand: 1, from: 4.8, lasts: 0.9, d: box(196, 122, 92, 46, 33) },
  { hand: 1, from: 5.8, lasts: 0.6, thin: true, d: words(214, 148, 54, 81) },
];
