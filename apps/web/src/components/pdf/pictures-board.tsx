import type { PdfOptions } from "$/lib/tools/pdf";
import { useQuery } from "@tanstack/react-query";

import { blobUrl, formatBytes } from "@/lib/utils";
import { type FileItem, useFiles } from "@/stores/files-store";

import { PageFit, Paper, tileGrid } from "./page-thumb";
import { pictureQuery } from "./pdf-query";
import { inside, placePicture } from "./sheet-layout";
import { FileTile, orderFiles } from "./sort-tile";
import { useSortable } from "./sortable";

type Options = PdfOptions<"images-to-pdf">;

/** The pages of the PDF to be, one picture on each. */
export function PicturesBoard({ options }: { options: Options }) {
  const items = useFiles((s) => s.image);
  const { ref } = useSortable({ onOrder: (ids) => orderFiles("image", ids) });
  const { className, style } = tileGrid(items.length, "gap-x-5 gap-y-7 py-3");
  return (
    <ol
      ref={ref}
      data-sort-list
      aria-label="Pages in order"
      style={style}
      className={`${className} max-sm:grid-cols-2`}
    >
      {items.map((item, i) => (
        <PictureTile
          key={item.id}
          item={item}
          options={options}
          at={i}
          total={items.length}
        />
      ))}
    </ol>
  );
}

function PictureTile({
  item,
  options,
  at,
  total,
}: {
  item: FileItem;
  options: Options;
  at: number;
  total: number;
}) {
  const { data } = useQuery(pictureQuery(item));
  const { sheet, area, picture } = placePicture(
    options,
    data ?? { width: 3, height: 4 },
  );
  return (
    <FileTile
      id={item.id}
      pool="image"
      name={item.file.name}
      at={at}
      total={total}
      details={
        data
          ? `${data.width}×${data.height} · ${formatBytes(item.file.size)}`
          : formatBytes(item.file.size)
      }
    >
      <PageFit size={sheet}>
        <Paper
          className="w-full"
          style={{ aspectRatio: `${sheet.width} / ${sheet.height}` }}
        >
          <span
            className="absolute overflow-hidden transition-[top,left,width,height] duration-200"
            style={inside(area, sheet)}
          >
            {data && (
              <img
                src={blobUrl(item.file)}
                alt=""
                draggable={false}
                className="absolute max-w-none"
                style={inside(picture, area)}
              />
            )}
          </span>
        </Paper>
      </PageFit>
    </FileTile>
  );
}
