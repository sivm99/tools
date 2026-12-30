import type { ImageOptions } from "$/lib/tools/image";
import { queryOptions } from "@tanstack/react-query";

import { runTool, type ToolResult } from "@/lib/api";
import type { FileItem } from "@/stores/files-store";

import { onWhite } from "./flatten";
import { sizeOf } from "./picture";

/** `percent` scales every picture by its own size; the server only knows pixels. */
export type Settings = Partial<ImageOptions> & { percent?: number };

export type ImageMeta = {
  from: { width: number; height: number; format: string };
  format: string;
  width: number;
  height: number;
  quality: number | null;
  missedTarget: boolean;
  /** Transparent parts were put on white, because the result is a JPEG. */
  whitened: boolean;
};
export type ImageResult = ToolResult<ImageMeta>;

async function process(
  file: File,
  { percent, ...options }: Settings,
  signal: AbortSignal,
): Promise<ImageResult> {
  const input = options.format === "jpeg" ? await onWhite(file) : file;
  if (percent) {
    const { width } = await sizeOf(file);
    options.width = Math.max(1, Math.round((width * percent) / 100));
    options.enlarge = percent > 100;
  }
  const { file: made, meta } = await runTool<ImageMeta>(
    "/image/process",
    { file: input, options },
    signal,
  );
  return { file: made, meta: { ...meta, whitened: input !== file } };
}

/** One picture with one set of options. Cached, so going back to earlier settings is instant. */
export const imageQuery = (item: FileItem | undefined, options: Settings) =>
  queryOptions({
    queryKey: ["image", item?.id, options],
    queryFn: ({ signal }) => process(item!.file, options, signal),
    enabled: !!item,
    placeholderData: (last, from) =>
      from?.queryKey[1] === item?.id ? last : undefined,
  });
