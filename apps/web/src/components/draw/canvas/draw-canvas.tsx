import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";
import { viewStore } from "@/stores/view-store";

import { type Tool, useDraw } from "../store/state";
import { Blocks } from "./blocks";
import { fit, reveal, startCamera } from "./camera";
import { startClipboard } from "./clipboard";
import { startGestures } from "./gestures";
import { Guests } from "./guests";
import { Handles } from "./handles";
import { startKeys } from "./keys";
import { Draft, PickArea, Shapes } from "./shapes";
import { startTelling } from "./tell";

/** The page listens to every hand, key and wheel for as long as it is there. */
function startPage(page: HTMLDivElement | null) {
  if (!page) return;
  const stops = [
    startCamera(),
    startGestures(page),
    startKeys(page),
    startClipboard(),
    startTelling(page),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}

/** Written straight to the page, so moving the camera renders nothing. */
function followCamera(layer: HTMLDivElement | null) {
  if (!layer) return;
  const handles = layer.querySelector<HTMLElement>("[data-handles]");
  const write = () => {
    const { x, y, zoom } = viewStore.getState();
    layer.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    handles?.style.setProperty("--grow", String(1 / zoom));
  };
  write();
  return viewStore.subscribe(write);
}

/** Shows a block that was just selected, once the panels beside it have taken their place. */
function revealSelected() {
  let frame = 0;
  const stop = useDraw.subscribe((s, prev) => {
    if (!s.selected) return;
    if (s.selected === prev.selected && s.details === prev.details) return;
    cancelAnimationFrame(frame);
    const id = s.selected;
    frame = requestAnimationFrame(() => reveal(id));
  });
  return () => {
    cancelAnimationFrame(frame);
    stop();
  };
}

const CURSORS: Partial<Record<Tool, string>> = {
  select: "cursor-grab active:cursor-grabbing",
  text: "cursor-text",
  heading: "cursor-text",
};

export function DrawCanvas() {
  const layer = useRef<HTMLDivElement>(null);
  const cursor = useDraw((s) =>
    s.moving ? "cursor-crosshair" : (CURSORS[s.tool] ?? "cursor-crosshair"),
  );
  useEffect(() => {
    fit(false);
    const stopCamera = followCamera(layer.current);
    const stopReveal = revealSelected();
    return () => {
      stopCamera?.();
      stopReveal();
    };
  }, []);

  return (
    <div ref={startPage} className={cn("draw-page", cursor)}>
      <div ref={layer} className="absolute top-0 left-0 origin-top-left">
        <Shapes where="behind" />
        <Blocks />
        <Shapes where="front" />
        <Draft />
        <div data-handles>
          <PickArea />
          <Handles />
        </div>
      </div>
      <Guests />
    </div>
  );
}
