import type { Size } from "./picture";

export const MAX_SIDE = 12_000;

export type Box = {
  width: number;
  height: number;
  fit: "inside" | "fill";
  enlarge: boolean;
};

const whole = (n: number) => Math.max(1, Math.round(n));

/** The size the server will make, so it can be shown before the server answers. 0 means "follow the other side". */
export function outputSize(
  from: Size,
  { width, height, fit, enlarge }: Box,
): Size {
  if (!width && !height) return from;
  if (width && height && fit === "fill") return { width, height };
  let scale = Math.min(
    width ? width / from.width : Number.POSITIVE_INFINITY,
    height ? height / from.height : Number.POSITIVE_INFINITY,
  );
  if (!enlarge) scale = Math.min(1, scale);
  return {
    width: whole(from.width * scale),
    height: whole(from.height * scale),
  };
}

/**
 * How large the result is drawn, as fractions of the sheet around it. The scale is a square root:
 * a tenth of the size is drawn at a third, small but still big enough to take hold of.
 */
export function drawnSize(from: Size, to: Size) {
  const w = to.width / from.width;
  const h = to.height / from.height;
  const root = Math.sqrt(Math.max(w, h));
  const original = root > 1 ? 1 / root : 1;
  return {
    original,
    width: (w / root) * original,
    height: (h / root) * original,
  };
}

/** The opposite: from how large it is drawn (1 = the original's box) to pixels. */
export function draggedSize(
  from: Size,
  drawn: { width: number; height: number },
  { locked, enlarge }: { locked: boolean; enlarge: boolean },
): Size {
  const side = Math.max(drawn.width, drawn.height, 0.01);
  const limit = enlarge ? MAX_SIDE / Math.max(from.width, from.height) : 1;
  const scale = (part: number) => Math.min(limit, Math.max(0, part) * side);
  return {
    width: whole(from.width * scale(locked ? side : drawn.width)),
    height: whole(from.height * scale(locked ? side : drawn.height)),
  };
}
