import { Scissors } from "lucide-react";
import type { CSSProperties } from "react";

import type { PdfPage } from "@/lib/pdf-preview";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/stores/files-store";

import { PageNumber } from "./page-grid";
import { PageFit, PageThumb, tileGrid } from "./page-thumb";
import { partByPage } from "./split-model";

/** Neighbours are always far apart on the colour wheel. */
const partColor = (part: number) =>
  `oklch(0.7 0.15 ${(35 + part * 137.5) % 360})`;

/** Pages lie in coloured strips, one per new file. With `onCut` the scissors between them work. */
export function SplitBoard({
  item,
  pages,
  parts,
  onCut,
  onLeaveOut,
}: {
  item: FileItem;
  pages: PdfPage[];
  parts: number[][];
  onCut?: (page: number) => void;
  onLeaveOut?: (page: number) => void;
}) {
  const owner = partByPage(parts, pages.length);
  const grid = tileGrid(pages.length, "gap-x-0 gap-y-5 px-5 py-2");
  return (
    <ol {...grid} aria-label="Pages">
      {pages.map((page, i) => {
        const part = owner[i]!;
        const isOut = part < 0;
        const starts = part !== owner[i - 1];
        const ends = part !== owner[i + 1];
        const canCut =
          onCut && i < pages.length - 1 && !isOut && owner[i + 1]! >= 0;
        return (
          <li
            key={i}
            style={
              {
                "--part": isOut ? "transparent" : partColor(part),
              } as CSSProperties
            }
            className={cn(
              "relative border-2 border-(--part) bg-(--part)/14 px-3 pt-7 pb-2 transition-[background,border-color] duration-200",
              starts ? "rounded-l-2xl" : "border-l-transparent",
              ends ? "rounded-r-2xl" : "border-r-transparent",
            )}
          >
            {starts && !isOut && (
              <span className="absolute top-1.5 left-3 font-mono text-xs font-medium whitespace-nowrap">
                File {part + 1}
              </span>
            )}
            <button
              type="button"
              disabled={!onLeaveOut}
              aria-pressed={!isOut}
              aria-label={`Page ${i + 1}, ${isOut ? "left out" : `file ${part + 1}`}`}
              onClick={() => onLeaveOut?.(i)}
              className="group/page block w-full rounded-lg"
            >
              <PageFit
                size={page}
                className={cn(
                  "transition-opacity",
                  isOut
                    ? "opacity-30 grayscale"
                    : "group-enabled/page:group-hover/page:opacity-80",
                )}
              >
                <PageThumb item={item} page={i} size={page} />
              </PageFit>
              <PageNumber>{isOut ? `${i + 1} left out` : i + 1}</PageNumber>
            </button>
            {canCut && (
              <button
                type="button"
                aria-pressed={ends}
                aria-label={
                  ends
                    ? `Join pages ${i + 1} and ${i + 2}`
                    : `Cut after page ${i + 1}`
                }
                onClick={() => onCut(i)}
                className={cn(
                  "group/cut absolute top-1/2 -right-5 z-10 grid size-10 -translate-y-1/2 place-items-center",
                  ends && "-right-[21px]",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-full border bg-surface text-fg transition-[scale,color] group-hover/cut:scale-120 group-hover/cut:border-accent group-hover/cut:text-accent",
                    ends &&
                      "border-accent bg-accent text-accent-ink group-hover/cut:text-accent-ink",
                  )}
                >
                  <Scissors className="size-3.5 -rotate-90" aria-hidden />
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}
