import { queryOptions } from "@tanstack/react-query";

import { imageIntake } from "@/components/image/image-intake";
import type { Intake } from "@/components/workbench/drop-zone";
import type { FileItem } from "@/stores/files-store";

import type { LogoPicture } from "../draw/qr-svg";

export const logoIntake: Intake = { ...imageIntake(1), pool: "qr" };

const LARGEST = 384;

/** Small enough to live inside the SVG. Always a PNG, whatever was uploaded. */
async function toLogo(file: File): Promise<LogoPicture> {
  const picture = await createImageBitmap(file);
  const { width, height } = picture;
  const scale = Math.min(1, LARGEST / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas
    .getContext("2d")!
    .drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return { href: canvas.toDataURL("image/png"), ratio: width / height };
}

export const logoQuery = (item: FileItem | undefined) =>
  queryOptions({
    queryKey: ["qr-logo", item?.id],
    queryFn: () => toLogo(item!.file),
    enabled: !!item,
    staleTime: Infinity,
  });
