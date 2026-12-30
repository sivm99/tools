import { useQuery } from "@tanstack/react-query";
import type { CSSProperties } from "react";

import { Artboard, Stage } from "@/components/workbench/stage";
import type { ToolResult } from "@/lib/api";
import { formatBytes, plural } from "@/lib/utils";

import { pageWidth } from "./page-stage";
import { PageThumb, STAGE_PX } from "./page-thumb";
import { asItem, pdfInfoQuery, useCurrentPdf } from "./pdf-query";

export type CompressMeta = {
  before: number;
  after: number;
  saved: number;
  images: number;
};

/** The first page, before and after under a line you can drag, and how much was saved. */
export function CompressStage({
  result,
}: {
  result: ToolResult<CompressMeta>;
}) {
  const { item, pages } = useCurrentPdf();
  const after = asItem(result.file);
  const { data } = useQuery(pdfInfoQuery(after));
  const page = pages[0];
  if (!item || !page) return null;
  const { before, after: size, saved, images } = result.meta;
  const percent = Math.round((saved / before) * 100);
  return (
    <>
      <div className="rise flex flex-wrap items-end gap-x-5 gap-y-1 px-1 py-2">
        <p className="font-display text-[clamp(3.2rem,2rem+6vw,6rem)] leading-[0.9] font-semibold tracking-tighter text-accent tabular-nums">
          {percent > 0 ? `−${percent}%` : "0%"}
        </p>
        <div className="min-w-48 flex-1 pb-1">
          <p className="text-[15px]">
            {percent > 0
              ? `${formatBytes(saved)} lighter${images ? `, ${plural(images, "picture")} made smaller` : ""}.`
              : "This PDF is already as small as it gets."}
          </p>
          <div aria-hidden className="mt-2 h-2 max-w-md rounded-full bg-line">
            <div
              className="h-full w-(--after) rounded-full bg-accent transition-[width] duration-1000 ease-out-quint starting:w-full"
              style={
                { "--after": `${(size / before) * 100}%` } as CSSProperties
              }
            />
          </div>
        </div>
      </div>
      <Stage>
        <Artboard label="Drag the line to compare">
          <div
            className="relative [--cut:50%]"
            style={{ width: pageWidth(page, "44dvh") }}
          >
            {data ? (
              <PageThumb item={after} page={0} size={page} px={STAGE_PX} />
            ) : (
              <PageThumb item={item} page={0} size={page} px={STAGE_PX} />
            )}
            <div className="absolute inset-0 [clip-path:inset(0_calc(100%-var(--cut))_0_0)]">
              <PageThumb item={item} page={0} size={page} px={STAGE_PX} />
            </div>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-(--cut) w-0.5 -translate-x-1/2 scale-x-(--unzoom) bg-accent"
            />
            <input
              type="range"
              aria-label="Compare before and after"
              defaultValue={50}
              step={0.1}
              onInput={({ currentTarget }) =>
                currentTarget.parentElement?.style.setProperty(
                  "--cut",
                  `${currentTarget.value}%`,
                )
              }
              className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
            />
            <Tag className="left-2">Before</Tag>
            <Tag className="right-2">After</Tag>
          </div>
        </Artboard>
      </Stage>
    </>
  );
}

const Tag = ({
  className,
  children,
}: {
  className: string;
  children: string;
}) => (
  <span
    className={`pointer-events-none absolute top-2 rounded bg-black/65 px-1.5 py-0.5 text-xs text-white ${className}`}
  >
    {children}
  </span>
);
