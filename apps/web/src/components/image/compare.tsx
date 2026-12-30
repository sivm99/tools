import type { ReactNode } from "react";

import { fitWidth } from "@/components/workbench/stage";
import { blobUrl } from "@/lib/utils";

/** Drag the line: before on the left, after on the right. A range input, so keys work too. */
export const Compare = ({
  before,
  after,
  width,
  height,
}: {
  before: File;
  /** One or more pictures that fill the frame. */
  after: ReactNode;
  width: number;
  height: number;
}) => (
  <div
    className="checker relative grid max-w-full overflow-hidden [--cut:50%] *:col-start-1 *:row-start-1"
    style={{
      aspectRatio: `${width} / ${height}`,
      width: fitWidth(width, height),
    }}
  >
    <div className="grid size-full [clip-path:inset(0_0_0_var(--cut))] *:col-start-1 *:row-start-1 *:size-full">
      {after}
    </div>
    <img
      src={blobUrl(before)}
      alt="Before"
      className="size-full object-fill [clip-path:inset(0_calc(100%-var(--cut))_0_0)]"
    />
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
      className="size-full cursor-ew-resize touch-pan-y opacity-0"
    />
    <span className="pointer-events-none absolute top-2 left-2 rounded bg-black/65 px-1.5 py-0.5 text-xs text-white">
      Before
    </span>
    <span className="pointer-events-none absolute top-2 right-2 rounded bg-black/65 px-1.5 py-0.5 text-xs text-white">
      After
    </span>
  </div>
);
