import { encode } from "uqr";

import type { Grid } from "./outline";
import type { QrStyle } from "./style";

/** Share of the data that a logo may cover. H repairs about 30% of it; the rest is for dirt and bad light. */
const COVER = 0.12;
const DATA = 0;

export type Hole = { x: number; y: number; width: number; height: number };

const inEye = (size: number, x: number, y: number) =>
  (x < 7 && (y < 7 || y >= size - 7)) || (x >= size - 7 && y < 7);

const odd = (value: number) => Math.max(3, 2 * Math.floor(value / 2) + 1);

function inHole(hole: Hole, round: boolean, x: number, y: number) {
  const dx = Math.abs(x + 0.5 - hole.x - hole.width / 2) / (hole.width / 2);
  const dy = Math.abs(y + 0.5 - hole.y - hole.height / 2) / (hole.height / 2);
  return round ? Math.hypot(dx, dy) < 1.04 : dx < 1 && dy < 1;
}

/** The largest hole of this shape, up to the size asked for, that the code can repair. */
function fitHole(
  { size, types }: { size: number; types: number[][] },
  share: number,
  ratio: number,
  round: boolean,
): Hole {
  const data = types.flat().filter((type) => type === DATA).length;
  for (let side = odd(size * share); ; side -= 2) {
    const width = ratio < 1 ? odd(side * ratio) : side;
    const height = ratio > 1 ? odd(side / ratio) : side;
    const hole = {
      x: (size - width) / 2,
      y: (size - height) / 2,
      width,
      height,
    };
    const covered = types.flatMap((row, y) =>
      row.filter((_, x) => inHole(hole, round, x, y)),
    ).length;
    if (covered / data <= COVER || side <= 3) return hole;
  }
}

export type Matrix = {
  size: number;
  version: number;
  ecc: QrStyle["ecc"];
  /** Dark modules without the eyes and what the logo covers. */
  on: Grid;
  hole: Hole | null;
};

export const tooLong = "That's too much for one code. Shorten the text.";

/** `ratio` is the logo's width / height; null when there is none. */
export function buildMatrix(
  text: string,
  { ecc, logoSize, logoShape }: Pick<QrStyle, "ecc" | "logoSize" | "logoShape">,
  ratio: number | null,
): Matrix | null {
  const level = ratio ? "H" : ecc;
  try {
    const { data, types, size, version } = encode(text, {
      ecc: level,
      boostEcc: true,
      border: 0,
      minVersion: ratio ? 3 : 1,
    });
    const round = logoShape === "circle";
    const hole = ratio
      ? fitHole({ size, types }, logoSize / 100, round ? 1 : ratio, round)
      : null;
    return {
      size,
      version,
      ecc: level,
      hole,
      on: (x, y) =>
        !!data[y]?.[x] &&
        !inEye(size, x, y) &&
        !(hole && inHole(hole, round, x, y)),
    };
  } catch (error) {
    if (error instanceof RangeError || /too long/i.test(String(error)))
      return null;
    throw error;
  }
}
