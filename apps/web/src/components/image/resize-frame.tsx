import { fitWidth } from "@/components/workbench/stage";
import { blobUrl } from "@/lib/utils";

import type { Size } from "./picture";
import { follow, nudge } from "./pointer";
import { draggedSize, drawnSize } from "./resize-math";

const CORNERS = [
  { name: "top left", x: -1, y: -1, look: "top-0 left-0 cursor-nwse-resize" },
  {
    name: "top right",
    x: 1,
    y: -1,
    look: "top-0 left-full cursor-nesw-resize",
  },
  {
    name: "bottom left",
    x: -1,
    y: 1,
    look: "top-full left-0 cursor-nesw-resize",
  },
  {
    name: "bottom right",
    x: 1,
    y: 1,
    look: "top-full left-full cursor-nwse-resize",
  },
];
const SMALLEST_SHEET = 460;

/** The result inside a dashed outline of the original. Any corner can be dragged. */
export function ResizeFrame({
  file,
  made,
  from,
  to,
  locked,
  enlarge,
  onResize,
}: {
  file: File;
  made: File | undefined;
  from: Size;
  to: Size;
  locked: boolean;
  enlarge: boolean;
  onResize: (size: Size) => void;
}) {
  const drawn = drawnSize(from, to);
  const grow = Math.max(1, SMALLEST_SHEET / Math.max(from.width, from.height));
  const drag = (
    e: React.PointerEvent<HTMLElement>,
    corner: { x: number; y: number },
  ) => {
    const sheet = e.currentTarget.closest("[data-sheet]")!;
    const box = sheet.getBoundingClientRect();
    const start = {
      width: drawn.width / drawn.original,
      height: drawn.height / drawn.original,
    };
    follow(e, (dx, dy) => {
      let width =
        start.width + (2 * dx * corner.x) / (box.width * drawn.original);
      let height =
        start.height + (2 * dy * corner.y) / (box.height * drawn.original);
      if (locked) {
        const more = width - start.width;
        const taller = height - start.height;
        const change = Math.abs(more) > Math.abs(taller) ? more : taller;
        width = Math.max(start.width, start.height) + change;
        height = width;
      }
      onResize(draggedSize(from, { width, height }, { locked, enlarge }));
    });
  };

  return (
    <div
      data-sheet
      className="rise relative grid max-w-full place-items-center"
      style={{
        aspectRatio: `${from.width} / ${from.height}`,
        width: fitWidth(from.width * grow, from.height * grow, "56dvh"),
      }}
    >
      <span
        aria-hidden
        className="absolute rounded-[2px] border border-dashed border-muted/60"
        style={{
          width: `${drawn.original * 100}%`,
          height: `${drawn.original * 100}%`,
        }}
      />
      <div
        className="relative outline-[1.5px] outline-accent"
        style={{
          width: `${drawn.width * 100}%`,
          height: `${drawn.height * 100}%`,
        }}
      >
        <div className="checker grid size-full *:col-start-1 *:row-start-1 *:size-full">
          <img src={blobUrl(file)} alt={file.name} />
          {made && <img src={blobUrl(made)} alt="" />}
        </div>
        {CORNERS.map((corner) => (
          <button
            key={corner.name}
            type="button"
            aria-label={`Resize from the ${corner.name} corner. Arrow keys work too.`}
            onPointerDown={(e) => drag(e, corner)}
            onKeyDown={(e) => {
              const by = nudge(e);
              if (!by) return;
              const width = Math.max(1, to.width + by[0]);
              const height = Math.max(1, to.height + by[1]);
              const scale = by[0] ? width / to.width : height / to.height;
              onResize(
                locked
                  ? {
                      width: Math.max(1, Math.round(to.width * scale)),
                      height: Math.max(1, Math.round(to.height * scale)),
                    }
                  : { width, height },
              );
            }}
            className={`absolute grid size-11 -translate-1/2 scale-(--unzoom) touch-none place-items-center ${corner.look}`}
          >
            <i className="size-3 border-[1.5px] border-accent bg-surface" />
          </button>
        ))}
        <span className="absolute top-full left-1/2 mt-3 origin-top -translate-x-1/2 scale-(--unzoom) rounded-md bg-accent px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-accent-ink tabular-nums">
          {to.width} × {to.height}
        </span>
      </div>
    </div>
  );
}
