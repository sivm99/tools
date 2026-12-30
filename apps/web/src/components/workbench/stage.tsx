import { Minus, Plus, Scan } from "lucide-react";
import type { ReactNode } from "react";
import { useStore } from "zustand";

import { cn } from "@/lib/utils";
import { panBy, resetView, viewStore, zoomAt } from "@/stores/view-store";

/** Drag to pan, ⌘/Ctrl + wheel or pinch to zoom. One finger still scrolls the page on a phone. */
function attach(stage: HTMLElement | null) {
  if (!stage) return;
  const stop = new AbortController();
  const { signal } = stop;
  const fingers = new Map<number, PointerEvent>();
  const local = (x: number, y: number) => {
    const box = stage.getBoundingClientRect();
    return [
      x - box.left - box.width / 2,
      y - box.top - box.height / 2,
    ] as const;
  };

  stage.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY / 180), ...local(e.clientX, e.clientY));
    },
    { passive: false, signal },
  );
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if ((e.target as Element).closest("button, input, a, label, [data-grab]"))
        return;
      fingers.set(e.pointerId, e);
      if (e.pointerType !== "touch") stage.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (e) => {
      const last = fingers.get(e.pointerId);
      if (!last) return;
      fingers.set(e.pointerId, e);
      const other = [...fingers.values()].find(
        (f) => f.pointerId !== e.pointerId,
      );
      if (other) {
        const before = Math.hypot(
          last.clientX - other.clientX,
          last.clientY - other.clientY,
        );
        const now = Math.hypot(
          e.clientX - other.clientX,
          e.clientY - other.clientY,
        );
        zoomAt(
          now / Math.max(1, before),
          ...local(
            (e.clientX + other.clientX) / 2,
            (e.clientY + other.clientY) / 2,
          ),
        );
      } else if (e.pointerType !== "touch")
        panBy(e.clientX - last.clientX, e.clientY - last.clientY);
    },
    { signal },
  );
  for (const end of ["pointerup", "pointercancel"] as const)
    stage.addEventListener(end, (e) => fingers.delete(e.pointerId), { signal });
  return () => stop.abort();
}

function follow(sheet: HTMLElement | null) {
  if (!sheet) return;
  const place = ({ x, y, zoom } = viewStore.getState()) => {
    sheet.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    sheet.style.setProperty("--unzoom", String(1 / zoom));
  };
  place();
  return viewStore.subscribe(place);
}

const Zoom = () => {
  const zoom = useStore(viewStore, (v) => v.zoom);
  const button =
    "grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg [&_svg]:size-4";
  return (
    <div className="panel absolute bottom-3 left-3 flex items-center p-0.5">
      <button
        type="button"
        className={button}
        aria-label="Zoom out"
        onClick={() => zoomAt(0.8, 0, 0)}
      >
        <Minus />
      </button>
      <output className="w-12 text-center font-mono text-xs text-muted tabular-nums">
        {Math.round(zoom * 100)}%
      </output>
      <button
        type="button"
        className={button}
        aria-label="Zoom in"
        onClick={() => zoomAt(1.25, 0, 0)}
      >
        <Plus />
      </button>
      <button
        type="button"
        className={button}
        aria-label="Fit to view"
        onClick={resetView}
      >
        <Scan />
      </button>
    </div>
  );
};

/** A piece of canvas with something on it. `overlay` stays put while the content moves. */
export const Stage = ({
  children,
  overlay,
  className,
}: {
  children: ReactNode;
  overlay?: ReactNode;
  className?: string;
}) => (
  <div
    ref={attach}
    className={cn(
      "relative grid min-h-[46dvh] flex-1 cursor-grab touch-pan-y place-items-center overflow-clip active:cursor-grabbing lg:min-h-[56dvh]",
      className,
    )}
  >
    <div
      ref={follow}
      className="@container grid size-full grid-cols-[minmax(0,1fr)] place-items-center p-3 pb-24 will-change-transform sm:p-8 sm:pb-16"
    >
      {children}
    </div>
    <Zoom />
    {overlay}
  </div>
);

/** CSS width for something of this shape: its real size, or as large as the stage allows. */
export const fitWidth = (width: number, height: number, tallest = "62dvh") =>
  `min(100cqi, ${width}px, calc(${tallest} * ${width / height}))`;

/** The selected thing on the stage: a frame with handles and its measurements underneath. */
export const Artboard = ({
  label,
  children,
  className,
}: {
  label?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <div className={cn("frame rise max-w-full", className)}>
    <i className="handle" />
    <i className="handle" />
    <i className="handle" />
    <i className="handle" />
    {children}
    {label && (
      <span className="absolute top-full left-1/2 mt-3 origin-top -translate-x-1/2 scale-(--unzoom) rounded-md bg-accent px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-accent-ink tabular-nums">
        {label}
      </span>
    )}
  </div>
);
