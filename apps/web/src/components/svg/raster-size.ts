import type { Size } from "./svg-size";

/** What every browser can draw: Safari on iPhone stops at 16.7 million pixels. */
const MAX_SIDE = 8192;
const MAX_AREA = 16_777_216;
export const ICON_SIZES = [16, 32, 48, 180, 192, 512];

export type RasterSettings = {
  by: "scale" | "exact" | "icons";
  scales: number[];
  width: number;
  height: number;
};

export function capSize({ width, height }: Size): Size & { capped: boolean } {
  const k = Math.min(
    1,
    MAX_SIDE / width,
    MAX_SIDE / height,
    Math.sqrt(MAX_AREA / (width * height)),
  );
  const side = (n: number) =>
    Math.max(1, k < 1 ? Math.floor(n * k) : Math.round(n));
  return { width: side(width), height: side(height), capped: k < 1 };
}

/** The pictures to make, largest last. A side left at 0 follows the drawing's shape. */
export function targetSizes(
  own: Size,
  { by, scales, width, height }: RasterSettings,
) {
  if (by === "icons")
    return ICON_SIZES.map((n) => ({ width: n, height: n, capped: false }));
  if (by === "exact")
    return [
      capSize({
        width:
          width || (height ? (height * own.width) / own.height : own.width),
        height:
          height || (width ? (width * own.height) / own.width : own.height),
      }),
    ];
  return scales
    .toSorted((a, b) => a - b)
    .map((k) => capSize({ width: own.width * k, height: own.height * k }));
}

/** Where the drawing goes: whole, centred, with `padding` percent of the shorter side around it. */
export function placeInside(own: Size, target: Size, padding: number) {
  const gap = (Math.min(target.width, target.height) * padding) / 100;
  const k = Math.min(
    (target.width - 2 * gap) / own.width,
    (target.height - 2 * gap) / own.height,
  );
  const width = Math.max(1, own.width * k);
  const height = Math.max(1, own.height * k);
  return {
    x: (target.width - width) / 2,
    y: (target.height - height) / 2,
    width,
    height,
  };
}
