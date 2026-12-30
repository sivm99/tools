import { stem } from "@/lib/utils";

import { context } from "./picture";

const MAY_BE_CLEAR = ["image/png", "image/webp", "image/gif"];
const PROBE = 512;

function hasClearParts(bitmap: ImageBitmap) {
  const scale = Math.min(1, PROBE / Math.max(bitmap.width, bitmap.height));
  const probe = new OffscreenCanvas(
    Math.ceil(bitmap.width * scale),
    Math.ceil(bitmap.height * scale),
  );
  const ctx = context(probe);
  ctx.drawImage(bitmap, 0, 0, probe.width, probe.height);
  const { data } = ctx.getImageData(0, 0, probe.width, probe.height);
  for (let i = 3; i < data.length; i += 4) if (data[i]! < 250) return true;
  return false;
}

/** JPEG has no transparency and the server would turn it black: put white behind it first. */
export async function onWhite(file: File) {
  if (!MAY_BE_CLEAR.includes(file.type)) return file;
  const bitmap = await createImageBitmap(file);
  try {
    if (!hasClearParts(bitmap)) return file;
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = context(canvas);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    return new File([blob], `${stem(file.name)}.png`, { type: "image/png" });
  } finally {
    bitmap.close();
  }
}
