import { GripVertical, RotateCw, Trash2 } from "lucide-react";
import { memo } from "react";

import type { PdfPage } from "@/lib/pdf-preview";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/stores/files-store";

import type { Turn } from "./organize-model";
import { Handles, PageFit, PageThumb, Paper } from "./page-thumb";
import { TILE_CLASS } from "./sort-tile";

const QUICK =
  "grid size-8 place-items-center rounded-lg bg-surface text-muted shadow-md hover:text-fg [&_svg]:size-4";

/** One place in the new order. Clicks are handled by the board, so hundreds of these stay cheap. */
export const OrganizeTile = memo(function OrganizeTile({
  id,
  at,
  item,
  page,
  size,
  turn,
  isSelected,
}: {
  id: string;
  at: number;
  item: FileItem;
  page: number | null;
  size: PdfPage;
  turn: Turn;
  isSelected: boolean;
}) {
  const name = page === null ? "Blank page" : `Page ${page + 1}`;
  return (
    <li data-id={id} data-at={at} className={cn(TILE_CLASS, "group/tile")}>
      <button
        type="button"
        data-grab="hold"
        aria-pressed={isSelected}
        aria-label={`${name}, place ${at + 1}${turn ? `, turned ${turn}°` : ""}`}
        aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight R Delete"
        className="block w-full touch-pan-y rounded-lg p-1.5 select-none [-webkit-touch-callout:none]"
      >
        <PageFit size={size} turn={turn} className={cn(isSelected && "frame")}>
          {isSelected && <Handles />}
          {page === null ? (
            <Paper
              className="w-full"
              style={{ aspectRatio: `${size.width} / ${size.height}` }}
            >
              <span className="absolute inset-0 grid place-items-center font-mono text-xs text-black/50">
                Blank
              </span>
            </Paper>
          ) : (
            <PageThumb item={item} page={page} size={size} />
          )}
        </PageFit>
      </button>
      <span className="flex h-10 items-center justify-center">
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 font-mono text-xs text-muted tabular-nums",
            isSelected && "bg-accent font-medium text-accent-ink",
          )}
        >
          {page === null ? "blank" : page + 1}
        </span>
        <span
          data-grab
          title="Drag to move"
          className="grid size-10 cursor-grab touch-none place-items-center text-muted pointer-fine:hidden"
        >
          <GripVertical className="size-4" aria-hidden />
        </span>
      </span>
      <span className="absolute top-1.5 right-1.5 hidden gap-1 in-data-sorting:hidden! pointer-fine:group-hover/tile:flex">
        {page !== null && (
          <button
            type="button"
            tabIndex={-1}
            data-act="turn"
            aria-label={`Turn ${name}`}
            className={QUICK}
          >
            <RotateCw />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          data-act="remove"
          aria-label={`Delete ${name}`}
          className={cn(QUICK, "hover:text-danger")}
        >
          <Trash2 />
        </button>
      </span>
    </li>
  );
});
