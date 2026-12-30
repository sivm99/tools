import { queryOptions, useQuery } from "@tanstack/react-query";

import { blobUrl } from "@/lib/utils";
import type { FileItem } from "@/stores/files-store";

export type Size = { width: number; height: number };

const LONGEST = 2048;

export async function sizeOf(file: File): Promise<Size> {
  const image = new Image();
  image.src = blobUrl(file);
  await image.decode();
  return { width: image.naturalWidth, height: image.naturalHeight };
}

export const sizeQuery = (item: FileItem | undefined) =>
  queryOptions({
    queryKey: ["image-size", item?.id],
    queryFn: () => sizeOf(item!.file),
    enabled: !!item,
  });

/** Width and height as the picture stands, once the browser has read them. */
export const useSize = (item: FileItem | undefined) =>
  useQuery(sizeQuery(item)).data;

/** The picture as pixels to read from, at most 2048 on the long side. */
export const pixelsQuery = (item: FileItem | undefined) =>
  queryOptions({
    queryKey: ["image-pixels", item?.id],
    queryFn: async () => {
      const bitmap = await createImageBitmap(item!.file);
      const scale = Math.min(
        1,
        LONGEST / Math.max(bitmap.width, bitmap.height),
      );
      const canvas = scaleDown(
        bitmap,
        Math.max(1, Math.round(bitmap.width * scale)),
        Math.max(1, Math.round(bitmap.height * scale)),
      );
      bitmap.close();
      return canvas;
    },
    enabled: !!item,
    structuralSharing: false,
  });

export function context(canvas: OffscreenCanvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser is out of canvas memory. Reload.");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

/** Halves the picture until it is close, because one big jump looks jagged in Safari. */
export function scaleDown(
  source: ImageBitmap | OffscreenCanvas,
  width: number,
  height: number,
): OffscreenCanvas {
  let from = source;
  while (from.width > width * 2 && from.height > height * 2) {
    const half = new OffscreenCanvas(
      Math.ceil(from.width / 2),
      Math.ceil(from.height / 2),
    );
    context(half).drawImage(from, 0, 0, half.width, half.height);
    from = half;
  }
  const canvas = new OffscreenCanvas(width, height);
  context(canvas).drawImage(from, 0, 0, width, height);
  return canvas;
}
