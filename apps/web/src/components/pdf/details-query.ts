import { queryOptions } from "@tanstack/react-query";

import { runTool } from "@/lib/api";
import type { FileItem } from "@/stores/files-store";

export type Details = Record<
  "title" | "author" | "subject" | "keywords" | "creator" | "producer",
  string
>;

/** What the file says about itself. The tool returns the old values with every run, so an empty run reads them. */
export const detailsQuery = (item: FileItem | undefined, isReady: boolean) =>
  queryOptions({
    queryKey: ["pdf-details", item?.id, item?.password ?? null],
    queryFn: async ({ signal }) => {
      const { meta } = await runTool<Details>(
        "/pdf/metadata",
        {
          files: [item!.file],
          secrets: { passwords: [item!.password ?? null] },
        },
        signal,
      );
      return meta;
    },
    enabled: !!item && isReady,
  });
