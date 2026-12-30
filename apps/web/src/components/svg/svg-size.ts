import type { SvgElement } from "./xml";

export type Size = { width: number; height: number };

const PER_UNIT: Record<string, number> = {
  "": 1,
  px: 1,
  pt: 4 / 3,
  pc: 16,
  mm: 96 / 25.4,
  cm: 96 / 2.54,
  in: 96,
  em: 16,
  rem: 16,
};

function toPixels(length: string | undefined) {
  const [, number, unit] =
    /^\s*([\d.]+(?:e[+-]?\d+)?)\s*([a-z%]*)\s*$/i.exec(length ?? "") ?? [];
  const px =
    Number(number) * (PER_UNIT[unit?.toLowerCase() ?? ""] ?? Number.NaN);
  return px > 0 && Number.isFinite(px) ? px : null;
}

function viewBoxOf(root: SvgElement) {
  const box = (root.attrs.viewBox ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  return box.length === 4 &&
    box.every(Number.isFinite) &&
    box[2]! > 0 &&
    box[3]! > 0
    ? { width: box[2]!, height: box[3]! }
    : null;
}

/** The drawing's own size: its width and height, filled in from the viewBox where they are missing. */
export function sizeOf(root: SvgElement): Size {
  const box = viewBoxOf(root);
  const width = toPixels(root.attrs.width);
  const height = toPixels(root.attrs.height);
  if (width && height) return { width, height };
  if (!box) return { width: width ?? 300, height: height ?? 150 };
  if (width) return { width, height: (width * box.height) / box.width };
  if (height) return { width: (height * box.width) / box.height, height };
  return box;
}

/** The same drawing at another size. Without a viewBox it would be cropped, so it gets one. */
export function resize(root: SvgElement, size: Size): SvgElement {
  const own = sizeOf(root);
  const viewBox = viewBoxOf(root)
    ? root.attrs.viewBox!
    : `0 0 ${own.width} ${own.height}`;
  return {
    ...root,
    attrs: {
      ...root.attrs,
      viewBox,
      width: String(size.width),
      height: String(size.height),
    },
  };
}

/** How large to show it: icons are drawn big enough to see. */
export function showSize({ width, height }: Size): Size {
  const k = 720 / Math.max(width, height);
  return { width: width * k, height: height * k };
}

export const sizeLabel = ({ width, height }: Size) =>
  `${Number(width.toFixed(1))} × ${Number(height.toFixed(1))}`;
