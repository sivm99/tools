import { type MouseEvent, type ReactNode, useRef } from "react";

import type { PdfPage } from "@/lib/pdf-preview";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/stores/files-store";

import { formatPages, isChosen } from "./page-spec";
import { Handles, PageFit, PageThumb, tileGrid } from "./page-thumb";

/** Every page as a tile. Tap to pick, shift-click to pick up to there. Nothing picked means all pages. */
export function PageGrid({
  item,
  pages,
  picked,
  onPick,
  turn,
  label,
  overlay,
}: {
  item: FileItem;
  pages: PdfPage[];
  picked: Set<number>;
  /** The new selection, as text for the `pages` option. */
  onPick?: (pages: string) => void;
  turn?: number;
  label?: (page: PdfPage, index: number) => ReactNode;
  overlay?: (page: PdfPage, index: number) => ReactNode;
}) {
  const last = useRef(0);
  const pick = (index: number, { shiftKey }: MouseEvent) => {
    const next = new Set(picked);
    if (shiftKey) {
      const [from, to] = [last.current, index].sort((a, b) => a - b);
      for (let i = from!; i <= to!; i++) next.add(i);
    } else if (!next.delete(index)) next.add(index);
    last.current = index;
    onPick?.(next.size === pages.length ? "" : formatPages(next));
  };
  return (
    <ol {...tileGrid(pages.length, "py-2")} aria-label="Pages">
      {pages.map((page, i) => {
        const isPicked = picked.has(i);
        const applies = isChosen(picked, i);
        return (
          <li key={i} className="[contain-intrinsic-size:auto_12rem]">
            <button
              type="button"
              disabled={!onPick}
              aria-pressed={onPick && isPicked}
              aria-label={`Page ${i + 1}`}
              onClick={(e) => pick(i, e)}
              className="group/page block w-full rounded-lg p-1.5 select-none"
            >
              <PageFit
                size={page}
                turn={applies ? turn : 0}
                className={cn(
                  isPicked && "frame",
                  !applies && "opacity-45 group-hover/page:opacity-80",
                )}
              >
                {isPicked && <Handles />}
                <PageThumb item={item} page={i} size={page}>
                  {applies && overlay?.(page, i)}
                </PageThumb>
              </PageFit>
              <PageNumber isOn={isPicked}>
                {label?.(page, i) ?? i + 1}
              </PageNumber>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export const PageNumber = ({
  isOn,
  children,
}: {
  isOn?: boolean;
  children: ReactNode;
}) => (
  <span className="mt-2 grid place-items-center">
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-muted tabular-nums",
        isOn && "bg-accent font-medium text-accent-ink",
      )}
    >
      {children}
    </span>
  </span>
);
