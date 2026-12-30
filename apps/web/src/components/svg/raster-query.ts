import {
  keepPreviousData,
  type QueryClient,
  queryOptions,
} from "@tanstack/react-query";

import type { FileItem } from "@/stores/files-store";

import { rasterize, type RasterLook } from "./raster";
import { type RasterSettings, targetSizes } from "./raster-size";
import { svgQuery } from "./svg-file";

/** Every size of one drawing, smallest first. */
export const rasterQuery = (
  client: QueryClient,
  item: FileItem | undefined,
  settings: RasterSettings,
  look: RasterLook,
) =>
  queryOptions({
    queryKey: ["svg", "raster", item?.id, settings, look],
    queryFn: async ({ signal }) => {
      const { root, size } = await client.ensureQueryData(svgQuery(item));
      const pictures = [];
      for (const target of targetSizes(size, settings)) {
        signal.throwIfAborted();
        pictures.push({
          ...target,
          file: await rasterize(root, target, look, item!.file.name),
        });
      }
      return pictures;
    },
    enabled: !!item,
    gcTime: 30_000,
    placeholderData: keepPreviousData,
  });
