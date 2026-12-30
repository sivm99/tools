import { fitWidth } from "@/components/workbench/stage";
import { blobUrl, cn } from "@/lib/utils";

import { type Area, type Grip, moved, pulled } from "./crop-math";
import type { Size } from "./picture";
import { follow, nudge } from "./pointer";

const GRIPS: (Grip & { name: string; look: string })[] = [
  { x: 0, y: -1, name: "top side", look: "top-0 left-1/2 cursor-ns-resize" },
  {
    x: 0,
    y: 1,
    name: "bottom side",
    look: "top-full left-1/2 cursor-ns-resize",
  },
  { x: -1, y: 0, name: "left side", look: "top-1/2 left-0 cursor-ew-resize" },
  {
    x: 1,
    y: 0,
    name: "right side",
    look: "top-1/2 left-full cursor-ew-resize",
  },
  {
    x: -1,
    y: -1,
    name: "top left corner",
    look: "top-0 left-0 cursor-nwse-resize",
  },
  {
    x: 1,
    y: -1,
    name: "top right corner",
    look: "top-0 left-full cursor-nesw-resize",
  },
  {
    x: -1,
    y: 1,
    name: "bottom left corner",
    look: "top-full left-0 cursor-nesw-resize",
  },
  {
    x: 1,
    y: 1,
    name: "bottom right corner",
    look: "top-full left-full cursor-nwse-resize",
  },
];
const STEP = 0.005;

const percent = (n: number) => `${n * 100}%`;
const place = ({ x, y, w, h }: Area) => ({
  left: percent(x),
  top: percent(y),
  width: percent(w),
  height: percent(h),
});

/** The picture with the part to keep. Drag it, pull a side or corner, or use the arrow keys. */
export function CropBox({
  file,
  size,
  area,
  shape,
  circle,
  label,
  onChange,
}: {
  file: File;
  size: Size;
  area: Area;
  shape: number | null;
  circle: boolean;
  label: string;
  onChange: (area: Area) => void;
}) {
  const drag = (
    e: React.PointerEvent<HTMLElement>,
    change: (dx: number, dy: number) => Area,
  ) => {
    const sheet = e.currentTarget.closest("[data-sheet]")!;
    const { width, height } = sheet.getBoundingClientRect();
    follow(e, (dx, dy) => onChange(change(dx / width, dy / height)));
  };
  const keys = (
    e: React.KeyboardEvent,
    change: (dx: number, dy: number) => Area,
  ) => {
    const by = nudge(e);
    if (by) onChange(change(by[0] * STEP, by[1] * STEP));
  };

  return (
    <div
      data-sheet
      className="rise relative max-w-full"
      style={{
        aspectRatio: `${size.width} / ${size.height}`,
        width: fitWidth(size.width, size.height),
      }}
    >
      <img
        src={blobUrl(file)}
        alt={file.name}
        className="checker size-full"
        draggable={false}
      />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className={cn(
            "absolute shadow-[0_0_0_9999px_rgb(0_0_0/0.6)]",
            circle && "rounded-full",
          )}
          style={place(area)}
        />
      </div>
      <div className="absolute" style={place(area)}>
        <button
          type="button"
          aria-label="The part to keep. Drag it or use the arrow keys."
          onPointerDown={(e) => drag(e, (dx, dy) => moved(area, dx, dy))}
          onKeyDown={(e) => keys(e, (dx, dy) => moved(area, dx, dy))}
          className="absolute inset-0 cursor-move touch-none outline-[1.5px] outline-offset-0 outline-accent"
        >
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 grid grid-cols-3 grid-rows-3 overflow-hidden",
              circle && "rounded-full",
            )}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <i
                key={i}
                className={cn(
                  "border-white/35",
                  i % 3 < 2 && "border-r",
                  i < 6 && "border-b",
                )}
              />
            ))}
          </span>
        </button>
        {GRIPS.map(({ name, look, ...grip }) => (
          <button
            key={name}
            type="button"
            aria-label={`Move the ${name}`}
            onPointerDown={(e) =>
              drag(e, (dx, dy) => pulled(area, grip, dx, dy, shape))
            }
            onKeyDown={(e) =>
              keys(e, (dx, dy) => pulled(area, grip, dx, dy, shape))
            }
            className={cn(
              "absolute grid size-11 -translate-1/2 scale-(--unzoom) touch-none place-items-center",
              look,
            )}
          >
            <i
              className={cn(
                "border-[1.5px] border-accent bg-surface",
                grip.x && grip.y
                  ? "size-3"
                  : grip.x
                    ? "h-5 w-1.5 rounded-full"
                    : "h-1.5 w-5 rounded-full",
              )}
            />
          </button>
        ))}
      </div>
      <span className="absolute top-full left-1/2 mt-4 origin-top -translate-x-1/2 scale-(--unzoom) rounded-md bg-accent px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-accent-ink tabular-nums">
        {label}
      </span>
    </div>
  );
}
