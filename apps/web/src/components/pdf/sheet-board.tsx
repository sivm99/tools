import type { PdfOptions } from "$/lib/tools/pdf";
import type { CSSProperties } from "react";

import type { PdfPage } from "@/lib/pdf-preview";
import type { FileItem } from "@/stores/files-store";

import { PageNumber } from "./page-grid";
import { formatPart } from "./page-spec";
import { PageThumb, Paper } from "./page-thumb";
import { arrangeSheet, inside } from "./sheet-layout";

/** The printed sheets, laid out the way they will come out. */
export function SheetBoard({
  item,
  pages,
  options,
}: {
  item: FileItem;
  pages: PdfPage[];
  options: PdfOptions<"n-up">;
}) {
  const { sheet, place } = arrangeSheet(options, pages);
  const { perSheet } = options;
  const count = Math.ceil(pages.length / perSheet);
  const isWide = sheet.width > sheet.height;
  const tile = `${count === 1 ? (isWide ? 46 : 32) : isWide ? 27 : 19}rem`;
  return (
    <ol
      aria-label="Sheets"
      style={{ "--tile": tile } as CSSProperties}
      className="grid grid-cols-[repeat(auto-fit,min(var(--tile),100%))] justify-center gap-6 px-2 py-3"
    >
      {Array.from({ length: count }, (_, s) => {
        const from = s * perSheet;
        const here = pages.slice(from, from + perSheet);
        return (
          <li key={s}>
            <Paper
              className="w-full"
              style={{ aspectRatio: `${sheet.width} / ${sheet.height}` }}
            >
              {here.map((page, slot) => (
                <span
                  key={slot}
                  className="absolute transition-[top,left,width,height] duration-300 ease-out-quint"
                  style={inside(place(slot, page), sheet)}
                >
                  <PageThumb
                    item={item}
                    page={from + slot}
                    size={page}
                    className="shadow-none"
                  >
                    {options.border && (
                      <span className="absolute inset-0 border border-[#b3b3b3]" />
                    )}
                  </PageThumb>
                </span>
              ))}
            </Paper>
            <PageNumber>
              Sheet {s + 1} · {formatPart(here.map((_, i) => from + i))}
            </PageNumber>
          </li>
        );
      })}
    </ol>
  );
}
