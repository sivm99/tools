import { useQueryClient } from "@tanstack/react-query";
import { type CSSProperties, type ReactNode, useCallback } from "react";

import { cn } from "@/lib/utils";
import type { FileItem } from "@/stores/files-store";

import { pageQuery } from "./pdf-query";

/** Sharp enough for a tile; the stage asks for more. */
const TILE_PX = 340;
export const STAGE_PX = 1400;

/** Draws the page once it comes near the screen and stays there for a moment. */
function useDrawnPage(item: FileItem, page: number, width: number) {
  const client = useQueryClient();
  return useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      let timer = 0;
      let isGone = false;
      const draw = async () => {
        try {
          const bitmap = await client.fetchQuery(pageQuery(item, page, width));
          if (isGone) return;
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
          canvas.dataset.state = "drawn";
        } catch {
          canvas.dataset.state = "failed";
        }
      };
      const watcher = new IntersectionObserver(
        ([entry]) => {
          clearTimeout(timer);
          if (!entry?.isIntersecting) return;
          timer = window.setTimeout(() => {
            watcher.disconnect();
            void draw();
          }, 60);
        },
        { rootMargin: "240px" },
      );
      watcher.observe(canvas);
      return () => {
        isGone = true;
        clearTimeout(timer);
        watcher.disconnect();
      };
    },
    [client, item, page, width],
  );
}

/** A sheet of white paper, whatever the theme. */
export const Paper = ({
  children,
  className,
  style,
}: {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) => (
  <span
    className={cn(
      "relative block overflow-hidden bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_10px_24px_-12px_rgb(0_0_0/0.45)]",
      className,
    )}
    style={style}
  >
    {children}
  </span>
);

/** One page of a PDF on paper. It fills its parent's width; `children` are drawn on top. */
export function PageThumb({
  item,
  page,
  size,
  px = TILE_PX,
  className,
  children,
}: {
  item: FileItem;
  page: number;
  size: { width: number; height: number };
  px?: number;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useDrawnPage(item, page, px);
  return (
    <Paper
      className={cn("w-full", className)}
      style={{ aspectRatio: `${size.width} / ${size.height}` }}
    >
      <canvas
        key={`${item.id}-${page}`}
        ref={ref}
        aria-hidden
        className="peer absolute inset-0 size-full opacity-0 transition-opacity duration-300 data-[state=drawn]:opacity-100"
      />
      <span
        aria-hidden
        className="absolute inset-0 overflow-hidden peer-data-[state]:hidden"
      >
        <span className="block h-full w-1/2 animate-[sweep_1.4s_ease-in-out_infinite] bg-linear-to-r from-transparent via-black/8 to-transparent" />
      </span>
      <span className="absolute inset-0 hidden place-items-center p-1 text-center font-mono text-xs text-black/50 peer-data-[state=failed]:grid">
        No preview
      </span>
      {children}
    </Paper>
  );
}

/** Centres a page of any shape in a square, so a grid stays even and a turned page still fits. */
export const PageFit = ({
  size,
  turn = 0,
  className,
  children,
}: {
  size: { width: number; height: number };
  turn?: number;
  className?: string;
  children: ReactNode;
}) => (
  <span className="grid aspect-square w-full place-items-center">
    <span
      className={cn(
        "relative block transition-[rotate] duration-300 ease-out-quint",
        className,
      )}
      style={{
        width: `${Math.min(1, size.width / size.height) * 100}%`,
        rotate: `${turn}deg`,
      }}
    >
      {children}
    </span>
  </span>
);

export const Handles = () => (
  <>
    <i className="handle" />
    <i className="handle" />
    <i className="handle" />
    <i className="handle" />
  </>
);

/** Fewer pages, larger tiles. Three across on a phone. */
export const tileGrid = (count: number, className?: string) => ({
  className: cn(
    "grid grid-cols-[repeat(auto-fit,min(var(--tile),calc((100%-1.5rem)/3)))] justify-center gap-x-3 gap-y-4",
    count < 3 &&
      "grid-cols-[repeat(auto-fit,min(var(--tile),calc((100%-0.75rem)/2)))]",
    className,
  ),
  style: {
    "--tile": count < 4 ? "17rem" : count < 9 ? "13rem" : "10rem",
  } as CSSProperties,
});
