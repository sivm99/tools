import { stem } from "@/lib/utils";

import { cleanSvg } from "./clean";
import { placeInside } from "./raster-size";
import { resize, type Size, sizeOf } from "./svg-size";
import { type SvgElement, SvgError, writeSvg } from "./xml";

export const RASTER_FORMATS = ["png", "webp", "jpeg"] as const;
export type RasterLook = {
  format: (typeof RASTER_FORMATS)[number];
  quality: number;
  /** null leaves it see-through. */
  background: string | null;
  padding: number;
};

async function loadSvg(root: SvgElement) {
  const image = new Image();
  const url = URL.createObjectURL(
    new Blob([writeSvg(root)], { type: "image/svg+xml" }),
  );
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    throw new SvgError(
      "This browser can't draw this SVG. Open it in a design app and export it again.",
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Draws the SVG at exactly this size, sharp at any scale. */
export async function rasterize(
  source: SvgElement,
  target: Size,
  look: RasterLook,
  name: string,
) {
  const root = cleanSvg(source);
  const at = placeInside(sizeOf(root), target, look.padding);
  const image = await loadSvg(resize(root, at));
  const canvas = new OffscreenCanvas(target.width, target.height);
  const pen = canvas.getContext("2d")!;
  const background =
    look.background ?? (look.format === "jpeg" ? "#ffffff" : null);
  if (background) {
    pen.fillStyle = background;
    pen.fillRect(0, 0, target.width, target.height);
  }
  pen.drawImage(image, at.x, at.y, at.width, at.height);
  const type = `image/${look.format}`;
  const blob = await canvas.convertToBlob({
    type,
    quality: look.quality / 100,
  });
  if (blob.type !== type)
    throw new SvgError(
      `This browser can't save ${look.format.toUpperCase()}. Choose PNG instead.`,
    );
  const extension = look.format === "jpeg" ? "jpg" : look.format;
  return new File(
    [blob],
    `${stem(name)}-${target.width}x${target.height}.${extension}`,
    { type },
  );
}
