import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Artboard, fitWidth, Stage } from "@/components/workbench/stage";
import type { PdfPage } from "@/lib/pdf-preview";
import { cn } from "@/lib/utils";

import { formatPages, isChosen, pickedPages } from "./page-spec";
import { PageFit, PageThumb, STAGE_PX } from "./page-thumb";
import { useCurrentPdf } from "./pdf-query";

/** Page width on the stage. Pages are in points, which look small at their real size. */
export const pageWidth = ({ width, height }: PdfPage, tallest?: string) =>
  fitWidth(width * 4, height * 4, tallest);

/** Moves only the strip, so the page itself stays where it is. */
function scrollStripTo(tile: HTMLElement | null) {
  const strip = tile?.parentElement;
  if (!tile || !strip) return;
  const left = tile.offsetLeft - strip.offsetLeft;
  const isHidden =
    left < strip.scrollLeft ||
    left + tile.offsetWidth > strip.scrollLeft + strip.clientWidth;
  if (isHidden)
    strip.scrollTo({ left: left - strip.clientWidth / 2, behavior: "smooth" });
}

/**
 * One page large on the stage and all of them in a strip below, with `overlay` drawn on every page
 * the tool will change. Tapping the strip picks pages and brings them up.
 */
export function PageStage({
  picked: spec,
  onPick,
  overlay,
  editor,
  label,
}: {
  picked: string;
  onPick: (pages: string) => void;
  overlay: (page: PdfPage, index: number) => ReactNode;
  /** Drawn on the large page in place of `overlay`, when it can be changed by hand. */
  editor?: (page: PdfPage, index: number) => ReactNode;
  label?: (page: PdfPage, index: number) => ReactNode;
}) {
  const { item, pages } = useCurrentPdf();
  const [asked, setAsked] = useState<number | null>(null);
  const picked = pickedPages(spec, pages.length);
  const first = picked.size ? Math.min(...picked) : 0;
  const at = Math.min(asked ?? first, pages.length - 1);
  const page = pages[at];
  if (!item || !page) return null;
  const applies = isChosen(picked, at);
  const tap = (index: number) => {
    const next = new Set(picked);
    if (!next.delete(index)) next.add(index);
    setAsked(index);
    onPick(next.size === pages.length ? "" : formatPages(next));
  };
  return (
    <>
      <Stage
        overlay={
          pages.length > 1 && (
            <Pager at={at} total={pages.length} onStep={setAsked} />
          )
        }
      >
        <Artboard
          key={item.id}
          // The editor brings a frame of its own.
          className={
            editor && applies ? "outline-0! [&>.handle]:hidden" : undefined
          }
          label={applies ? label?.(page, at) : `Page ${at + 1} stays as it is`}
        >
          <div className="relative" style={{ width: pageWidth(page, "52dvh") }}>
            <PageThumb item={item} page={at} size={page} px={STAGE_PX}>
              {applies && !editor && overlay(page, at)}
            </PageThumb>
            {applies && editor?.(page, at)}
          </div>
        </Artboard>
      </Stage>
      {pages.length > 1 && (
        <ol
          aria-label="Pages"
          className="flex gap-1 [scrollbar-width:thin] overflow-x-auto overscroll-x-contain px-1 pt-2 pb-3"
        >
          {pages.map((size, i) => (
            <li
              key={i}
              ref={i === at ? scrollStripTo : undefined}
              className="w-20 shrink-0"
            >
              <button
                type="button"
                aria-pressed={picked.has(i)}
                aria-label={`Page ${i + 1}`}
                onClick={() => tap(i)}
                className="block w-full rounded-lg p-1.5 select-none"
              >
                <PageFit
                  size={size}
                  className={cn(
                    picked.has(i) && "outline-2 outline-accent",
                    !isChosen(picked, i) && "opacity-45",
                  )}
                >
                  <PageThumb item={item} page={i} size={size}>
                    {isChosen(picked, i) && overlay(size, i)}
                  </PageThumb>
                </PageFit>
                <span
                  className={cn(
                    "mt-1 block text-center font-mono text-xs text-muted tabular-nums",
                    i === at && "font-semibold text-accent",
                  )}
                >
                  {i + 1}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

const Pager = ({
  at,
  total,
  onStep,
}: {
  at: number;
  total: number;
  onStep: (page: number) => void;
}) => {
  const button =
    "grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-35 [&_svg]:size-4";
  return (
    <div className="panel absolute right-3 bottom-3 flex items-center p-0.5">
      <button
        type="button"
        aria-label="Page before"
        className={button}
        disabled={at === 0}
        onClick={() => onStep(at - 1)}
      >
        <ChevronLeft />
      </button>
      <output className="min-w-14 text-center font-mono text-xs text-muted tabular-nums">
        {at + 1} / {total}
      </output>
      <button
        type="button"
        aria-label="Next page"
        className={button}
        disabled={at === total - 1}
        onClick={() => onStep(at + 1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
};

/** The first page alone, for tools that treat the file as a whole. */
export function CoverStage({
  label,
  children,
  className,
}: {
  label?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const { item, pages } = useCurrentPdf();
  const page = pages[0];
  if (!item || !page) return null;
  return (
    <Stage>
      <Artboard key={item.id} label={label}>
        <div className="relative" style={{ width: pageWidth(page, "54dvh") }}>
          <PageThumb
            item={item}
            page={0}
            size={page}
            px={STAGE_PX}
            className={className}
          />
          {children}
        </div>
      </Artboard>
    </Stage>
  );
}
