import { drawingArea } from "$/lib/draw";
import { Maximize, Minus, Plus } from "lucide-react";
import { useStore } from "zustand";

import { Help } from "@/components/help/help";
import { Button } from "@/components/ui/button";
import { viewStore } from "@/stores/view-store";

import { fit, zoomBy } from "../canvas/camera";
import { spotsOf } from "../canvas/spots";
import { useDraw } from "../store/state";
import { CanvasLook } from "./canvas-look";

const FitButton = () => (
  <button
    type="button"
    aria-label="Show everything"
    title="Show everything (0)"
    className="draw-tool"
    onClick={() => fit()}
  >
    <Maximize />
  </button>
);

export function ZoomBar({ roomy }: { roomy: boolean }) {
  const percent = useStore(viewStore, (v) => Math.round(v.zoom * 100));
  if (!roomy)
    return (
      <div className="panel absolute top-[4.1rem] right-0 flex flex-col p-0.5">
        <FitButton />
        <CanvasLook />
      </div>
    );
  return (
    <div className="panel pointer-events-auto flex items-center p-1">
      <button
        type="button"
        aria-label="Zoom out"
        title="Zoom out (-)"
        className="draw-tool"
        onClick={() => zoomBy(0.8)}
      >
        <Minus />
      </button>
      <button
        type="button"
        title="Back to full size"
        onClick={() => zoomBy(1 / viewStore.getState().zoom)}
        className="h-10 w-12 rounded-control font-mono text-xs text-muted tabular-nums hover:bg-surface-2 hover:text-fg"
      >
        {percent}%
      </button>
      <button
        type="button"
        aria-label="Zoom in"
        title="Zoom in (+)"
        className="draw-tool"
        onClick={() => zoomBy(1.25)}
      >
        <Plus />
      </button>
      <FitButton />
      <CanvasLook />
      <Help topic="/draw#page" label="Moving around" className="mx-1" />
    </div>
  );
}

/** The way back when the drawing is off the screen. */
export function LostButton() {
  const drawing = useDraw((s) => s.file.drawing);
  const isLost = useStore(viewStore, ({ x, y, zoom }) => {
    const all = drawingArea(drawing, spotsOf(drawing.blocks));
    return (
      all !== null &&
      (all.x1 * zoom + x < 0 ||
        all.y1 * zoom + y < 0 ||
        all.x0 * zoom + x > innerWidth ||
        all.y0 * zoom + y > innerHeight)
    );
  });
  if (!isLost) return null;
  return (
    <Button
      className="absolute top-20 left-1/2 -translate-x-1/2 shadow-panel"
      onClick={() => fit()}
    >
      <Maximize /> Back to the drawing
    </Button>
  );
}
