import type { Size } from "./picture";

/** All four are fractions of the picture, so one crop fits pictures of any size. */
export type Area = { x: number; y: number; w: number; h: number };
/** -1 is the left or top side, 1 the right or bottom, 0 neither. */
export type Grip = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

export const WHOLE = "0,0,1,1";
const SMALLEST = 0.02;

const clamp = (n: number, low: number, high: number) =>
  Math.min(Math.max(n, low), Math.max(low, high));

export const writeArea = ({ x, y, w, h }: Area) =>
  [x, y, w, h].map((n) => Number(n.toFixed(4))).join(",");

export function readArea(text: string): Area {
  const [x = 0, y = 0, w = 1, h = 1] = text.split(",").map(Number);
  const left = clamp(x, 0, 1 - SMALLEST);
  const top = clamp(y, 0, 1 - SMALLEST);
  return {
    x: left,
    y: top,
    w: clamp(w, SMALLEST, 1 - left),
    h: clamp(h, SMALLEST, 1 - top),
  };
}

/** A ratio in pixels as width ÷ height in fractions of this picture. */
export const inFractions = (ratio: number, { width, height }: Size) =>
  (ratio * height) / width;

/** The largest area of this shape inside `area`, in its middle. */
export function shaped(area: Area, shape: number | null): Area {
  if (!shape) return area;
  const w = Math.min(area.w, area.h * shape);
  const h = w / shape;
  return {
    x: area.x + (area.w - w) / 2,
    y: area.y + (area.h - h) / 2,
    w,
    h,
  };
}

export const moved = (area: Area, dx: number, dy: number): Area => ({
  ...area,
  x: clamp(area.x + dx, 0, 1 - area.w),
  y: clamp(area.y + dy, 0, 1 - area.h),
});

/** How far a side can grow: up to the edge it is pulled to, or both ways when it isn't pulled. */
function room(start: number, length: number, side: Grip["x"]) {
  if (side === 1) return 1 - start;
  if (side === -1) return start + length;
  return 2 * Math.min(start + length / 2, 1 - start - length / 2);
}

function placed(start: number, length: number, next: number, side: Grip["x"]) {
  if (side === 1) return start;
  return side === -1 ? start + length - next : start + (length - next) / 2;
}

/** The side or corner across from the one being pulled stays where it is. */
export function pulled(
  area: Area,
  grip: Grip,
  dx: number,
  dy: number,
  shape: number | null,
): Area {
  const roomW = room(area.x, area.w, grip.x);
  const roomH = room(area.y, area.h, grip.y);
  let w = clamp(area.w + dx * grip.x, SMALLEST, roomW);
  let h = clamp(area.h + dy * grip.y, SMALLEST, roomH);
  if (shape) {
    const byHeight =
      !grip.x ||
      (grip.y && Math.abs(h - area.h) * shape > Math.abs(w - area.w));
    const smallest = Math.max(SMALLEST, SMALLEST * shape);
    w = clamp(
      byHeight ? h * shape : w,
      smallest,
      Math.min(roomW, roomH * shape),
    );
    h = w / shape;
  }
  return {
    x: placed(area.x, area.w, w, grip.x),
    y: placed(area.y, area.h, h, grip.y),
    w,
    h,
  };
}

/** Whole pixels, never outside the picture. With a ratio the height follows the width exactly. */
export function toPixels(area: Area, from: Size, ratio: number | null) {
  const width = clamp(Math.round(area.w * from.width), 1, from.width);
  const height = clamp(
    Math.round(ratio ? width / ratio : area.h * from.height),
    1,
    from.height,
  );
  return {
    x: clamp(Math.round(area.x * from.width), 0, from.width - width),
    y: clamp(Math.round(area.y * from.height), 0, from.height - height),
    width,
    height,
  };
}

/** The size of the saved file: as cut out, or scaled to the width that was asked for. */
export function savedSize(cut: Size, width: number, ratio: number | null) {
  if (!width) return { width: cut.width, height: cut.height };
  const height = ratio ? width / ratio : (width * cut.height) / cut.width;
  return { width, height: Math.max(1, Math.round(height)) };
}
