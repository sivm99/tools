import type { Intake } from "@/components/workbench/drop-zone";
import { stem } from "@/lib/utils";

const READY = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
];

/** Small drawings are drawn larger, so an icon-sized SVG still gives sharp results. */
const SVG_SIDE = 1024;

/** HEIC, AVIF, SVG and the like: if this browser can show it, it becomes a PNG first. */
async function toReadable(file: File) {
  if (READY.includes(file.type)) return file;
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    const width = image.naturalWidth || SVG_SIDE;
    const height = image.naturalHeight || SVG_SIDE;
    const scale = file.type.startsWith("image/svg")
      ? Math.max(1, SVG_SIDE / Math.max(width, height))
      : 1;
    const canvas = new OffscreenCanvas(
      Math.round(width * scale),
      Math.round(height * scale),
    );
    canvas
      .getContext("2d")
      ?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    return new File([blob], `${stem(file.name)}.png`, { type: "image/png" });
  } finally {
    URL.revokeObjectURL(image.src);
  }
}

export const imageIntake = (max = 30): Intake => ({
  pool: "image",
  accept: "image/*,.heic,.heif",
  max,
  what: max === 1 ? "a picture" : "pictures",
  prepare: toReadable,
});
