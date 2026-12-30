import { queryOptions, useQuery } from "@tanstack/react-query";

import { pdfInfo, PdfPreviewError, renderPdfPage } from "@/lib/pdf-preview";
import { type FileItem, useFiles } from "@/stores/files-store";

const keyOf = (item: FileItem | undefined) => [
  item?.id,
  item?.password ?? null,
];

export const pdfInfoQuery = (item: FileItem | undefined) =>
  queryOptions({
    queryKey: ["pdf-info", ...keyOf(item)],
    queryFn: () => pdfInfo(item!.file, item!.password),
    enabled: !!item,
    retry: false,
    // The prompt for the password reads this query too, and would ask again as it appears.
    retryOnMount: false,
  });

/** Kept only briefly: once drawn, the canvas holds the pixels. */
export const pageQuery = (item: FileItem, page: number, width: number) =>
  queryOptions({
    queryKey: ["pdf-page", ...keyOf(item), page, width],
    queryFn: () => renderPdfPage(item.file, page, width, item.password),
    gcTime: 20_000,
    retry: false,
  });

export const isLockedError = (error: unknown) =>
  error instanceof PdfPreviewError &&
  (error.code === "password_needed" || error.code === "wrong_password");

/** The PDF being worked on: the first one of the pool. */
export function useCurrentPdf() {
  const item = useFiles((s) => s.pdf[0]);
  const { data, error, isPending } = useQuery(pdfInfoQuery(item));
  return {
    item,
    info: data,
    pages: data?.pages ?? [],
    total: data?.pages.length ?? 0,
    error,
    isPending: !!item && isPending,
    // While a password is being tried the prompt has to stay where it is.
    isLocked: isLockedError(error) || (isPending && !!item?.password),
  };
}

/** Natural size of a picture, the way it is shown. */
export const pictureQuery = (item: FileItem) =>
  queryOptions({
    queryKey: ["picture-size", item.id],
    queryFn: async () => {
      const bitmap = await createImageBitmap(item.file);
      const { width, height } = bitmap;
      bitmap.close();
      return { width, height };
    },
  });

const resultItems = new WeakMap<File, FileItem>();

/** A tool's output as something the previews can show. */
export function asItem(file: File): FileItem {
  let item = resultItems.get(file);
  if (!item) {
    item = { id: crypto.randomUUID(), file };
    resultItems.set(file, item);
  }
  return item;
}
