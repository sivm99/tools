import { stem } from "@/lib/utils";

import {
  inFractions,
  readArea,
  savedSize,
  shaped,
  toPixels,
} from "./crop-math";
import { type Crop, ratioOf } from "./crop-ratios";
import { context, scaleDown, type Size } from "./picture";

const EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Where to cut a picture of this size, and how large the result will be. */
export function plan(crop: Crop, from: Size) {
  const ratio = ratioOf(crop);
  const area = shaped(readArea(crop.box), ratio && inFractions(ratio, from));
  const cut = toPixels(area, from, ratio);
  return { area, cut, saved: savedSize(cut, crop.width, ratio) };
}

/** Cuts at full resolution and keeps the format; a circle needs PNG for its clear corners. */
export async function cropFile(file: File, crop: Crop) {
  const bitmap = await createImageBitmap(file);
  const { cut, saved } = plan(crop, bitmap);
  let canvas = new OffscreenCanvas(cut.width, cut.height);
  context(canvas).drawImage(bitmap, -cut.x, -cut.y);
  bitmap.close();
  if (saved.width !== cut.width || saved.height !== cut.height)
    canvas = scaleDown(canvas, saved.width, saved.height);
  if (crop.circle) {
    const ctx = context(canvas);
    ctx.globalCompositeOperation = "destination-in";
    ctx.beginPath();
    ctx.arc(
      saved.width / 2,
      saved.height / 2,
      Math.min(saved.width, saved.height) / 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  const wanted = crop.circle || !EXTENSION[file.type] ? "image/png" : file.type;
  // Safari can't write WebP and answers with a PNG, so the name goes by what came out.
  const blob = await canvas.convertToBlob({ type: wanted, quality: 0.92 });
  return new File([blob], `${stem(file.name)}-crop.${EXTENSION[blob.type]}`, {
    type: blob.type,
  });
}
