import { useQuery } from "@tanstack/react-query";

import { formatBytes, plural } from "@/lib/utils";
import { type FileItem, useFiles } from "@/stores/files-store";

import { LockedPrompt } from "./locked-prompt";
import { PageFit, PageThumb, Paper, tileGrid } from "./page-thumb";
import { isLockedError, pdfInfoQuery } from "./pdf-query";
import { FileTile, orderFiles } from "./sort-tile";
import { useSortable } from "./sortable";

const A4 = { width: 595, height: 842 };

/** Each PDF as its first page, in the order they will be joined. */
export function MergeBoard() {
  const items = useFiles((s) => s.pdf);
  const { ref } = useSortable({ onOrder: (ids) => orderFiles("pdf", ids) });
  const { className, style } = tileGrid(
    Math.max(4, items.length),
    "gap-x-5 gap-y-7 py-3",
  );
  return (
    <ol
      ref={ref}
      data-sort-list
      aria-label="Files in order"
      style={style}
      className={`${className} max-sm:grid-cols-2`}
    >
      {items.map((item, i) => (
        <MergeTile key={item.id} item={item} at={i} total={items.length} />
      ))}
    </ol>
  );
}

function MergeTile({
  item,
  at,
  total,
}: {
  item: FileItem;
  at: number;
  total: number;
}) {
  const { data, error, isPending } = useQuery(pdfInfoQuery(item));
  const isLocked = isLockedError(error) || (isPending && !!item.password);
  const page = data?.pages[0];
  const count = data ? `${plural(data.pages.length, "page")} · ` : "";
  return (
    <FileTile
      id={item.id}
      pool="pdf"
      name={item.file.name}
      at={at}
      total={total}
      details={count + formatBytes(item.file.size)}
    >
      {isLocked ? (
        <div className="grid aspect-square place-items-center">
          <LockedPrompt item={item} isSmall />
        </div>
      ) : (
        <PageFit size={page ?? A4}>
          {page && page && data.pages.length > 1 && (
            <Paper className="absolute! inset-0 translate-x-1.5 translate-y-1.5 bg-[#e9e9e6]" />
          )}
          {page ? (
            <PageThumb item={item} page={0} size={page} />
          ) : (
            <Paper className="grid aspect-[1/1.41] place-items-center">
              <span className="absolute inset-0 grid place-items-center p-2 text-center font-mono text-xs text-black/50">
                {error ? "No preview" : "Opening…"}
              </span>
            </Paper>
          )}
        </PageFit>
      )}
    </FileTile>
  );
}
