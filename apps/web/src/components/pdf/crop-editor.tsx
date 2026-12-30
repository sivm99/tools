import type { PointerEvent } from "react";

import { cn } from "@/lib/utils";

export type Margins = Record<"top" | "right" | "bottom" | "left", number>;
type Side = keyof Margins;

const MOST = 45;
const clamp = (value: number) => Math.min(MOST, Math.max(0, Math.round(value)));

const box = ({ top, right, bottom, left }: Margins) => ({
  inset: `${top}% ${right}% ${bottom}% ${left}%`,
});

/** The page with everything outside the crop dimmed. */
export const CropShade = ({ margins }: { margins: Margins }) => (
  <span
    className="absolute shadow-[0_0_0_9999px_rgb(7_9_13/0.55)]"
    style={box(margins)}
  />
);

const GRIPS: { sides: Side[]; name: string; className: string }[] = [
  {
    sides: ["top"],
    name: "top",
    className: "inset-x-5 -top-5 h-10 cursor-ns-resize",
  },
  {
    sides: ["bottom"],
    name: "bottom",
    className: "inset-x-5 -bottom-5 h-10 cursor-ns-resize",
  },
  {
    sides: ["left"],
    name: "left",
    className: "inset-y-5 -left-5 w-10 cursor-ew-resize",
  },
  {
    sides: ["right"],
    name: "right",
    className: "inset-y-5 -right-5 w-10 cursor-ew-resize",
  },
  {
    sides: ["top", "left"],
    name: "top left",
    className: "-top-5 -left-5 size-10 cursor-nwse-resize",
  },
  {
    sides: ["bottom", "right"],
    name: "bottom right",
    className: "-right-5 -bottom-5 size-10 cursor-nwse-resize",
  },
  {
    sides: ["top", "right"],
    name: "top right",
    className: "-top-5 -right-5 size-10 cursor-nesw-resize",
  },
  {
    sides: ["bottom", "left"],
    name: "bottom left",
    className: "-bottom-5 -left-5 size-10 cursor-nesw-resize",
  },
];

function shifted(start: Margins, sides: Side[], dx: number, dy: number) {
  if (sides.length === 4) {
    const x = Math.round(
      Math.max(
        -start.left,
        start.right - MOST,
        Math.min(dx, start.right, MOST - start.left),
      ),
    );
    const y = Math.round(
      Math.max(
        -start.top,
        start.bottom - MOST,
        Math.min(dy, start.bottom, MOST - start.top),
      ),
    );
    return {
      left: start.left + x,
      right: start.right - x,
      top: start.top + y,
      bottom: start.bottom - y,
    };
  }
  const by = { left: dx, right: -dx, top: dy, bottom: -dy };
  const next = { ...start };
  for (const side of sides) next[side] = clamp(start[side] + by[side]);
  return next;
}

/** Drag an edge or a corner, or the whole frame. The sliders do the same for the keyboard. */
export function CropEditor({
  margins,
  onChange,
}: {
  margins: Margins;
  onChange: (margins: Margins) => void;
}) {
  const grab = (sides: Side[]) => (down: PointerEvent<HTMLElement>) => {
    const grip = down.currentTarget;
    const page = grip.closest("[data-page]")?.getBoundingClientRect();
    if (!page || down.button !== 0) return;
    down.preventDefault();
    grip.setPointerCapture(down.pointerId);
    const stop = new AbortController();
    const { signal } = stop;
    grip.addEventListener(
      "pointermove",
      (e: globalThis.PointerEvent) =>
        onChange(
          shifted(
            margins,
            sides,
            ((e.clientX - down.clientX) / page.width) * 100,
            ((e.clientY - down.clientY) / page.height) * 100,
          ),
        ),
      { signal },
    );
    for (const end of ["pointerup", "pointercancel"] as const)
      grip.addEventListener(end, () => stop.abort(), { signal });
  };
  return (
    <div data-page className="absolute inset-0">
      <span className="absolute inset-0 overflow-hidden">
        <CropShade margins={margins} />
      </span>
      <div className="frame absolute!" style={box(margins)}>
        <i className="handle" />
        <i className="handle" />
        <i className="handle" />
        <i className="handle" />
        <span
          data-grab
          onPointerDown={grab(["top", "right", "bottom", "left"])}
          className="absolute inset-0 cursor-move touch-none pointer-coarse:pointer-events-none"
        />
        {GRIPS.map(({ sides, name, className }) => (
          <span
            key={name}
            data-grab
            onPointerDown={grab(sides)}
            className={cn("absolute z-1 touch-none", className)}
          />
        ))}
      </div>
    </div>
  );
}
