import {
  type Area,
  BLOCK,
  type BlockSpot,
  type Camera as Seen,
  drawingArea,
} from "$/lib/draw";

import { type View, viewStore } from "@/stores/view-store";

import { placeOf, useLive } from "../live/people";
import { cameraMoved, followPerson } from "../live/presence";
import { drawingNow } from "../store/state";
import { spotsOf } from "./spots";

export type Point = { x: number; y: number };

/*
 * The camera is the site's own view of the sheet, so the dots behind the page move with it. It is
 * measured from the corner of the window: a place on the page times `zoom` plus `x`, `y`.
 */
const MIN = 0.02;
const MAX = 4;
const GLIDE = 380;
const still = matchMedia("(prefers-reduced-motion: reduce)");
let flight = 0;

const clampZoom = (k: number) => Math.max(MIN, Math.min(MAX, k));
export const toPage = (x: number, y: number): Point => {
  const view = viewStore.getState();
  return { x: (x - view.x) / view.zoom, y: (y - view.y) / view.zoom };
};
export const toScreen = ({ x, y }: Point): Point => {
  const view = viewStore.getState();
  return { x: x * view.zoom + view.x, y: y * view.zoom + view.y };
};

/** Straight there, for moves made by hand. */
export function setCamera(view: View) {
  cancelAnimationFrame(flight);
  viewStore.setState(view);
}
/** Glides there, for moves made by a button. */
function glideTo(to: View) {
  cancelAnimationFrame(flight);
  if (still.matches || document.hidden) return viewStore.setState(to);
  const from = viewStore.getState();
  const began = performance.now();
  const step = (now: number) => {
    const t = Math.max(0, Math.min(1, (now - began) / GLIDE));
    const ease = 1 - (1 - t) ** 4;
    const zoom = from.zoom * (to.zoom / from.zoom) ** ease;
    const part =
      to.zoom === from.zoom ? ease : (zoom - from.zoom) / (to.zoom - from.zoom);
    viewStore.setState({
      zoom,
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part,
    });
    if (t < 1) flight = requestAnimationFrame(step);
  };
  flight = requestAnimationFrame(step);
}

const zoomed = (view: View, by: number, x: number, y: number): View => {
  const zoom = clampZoom(view.zoom * by);
  const k = zoom / view.zoom;
  return { zoom, x: x - (x - view.x) * k, y: y - (y - view.y) * k };
};
/** Moving the page by hand ends following someone. */
export function panBy(dx: number, dy: number) {
  followPerson(null);
  const view = viewStore.getState();
  setCamera({ ...view, x: view.x + dx, y: view.y + dy });
}
export function zoomAt(by: number, x: number, y: number) {
  followPerson(null);
  setCamera(zoomed(viewStore.getState(), by, x, y));
}

/** The part of the window nothing floats over. */
export function freeArea(): Area {
  const box = (name: string) =>
    document.querySelector(`[data-float="${name}"]`)?.getBoundingClientRect();
  const page = document.querySelector(".draw-ui")?.getBoundingClientRect();
  const area = {
    x0: page?.left ?? 0,
    y0: box("top")?.bottom ?? page?.top ?? 0,
    x1: page?.right ?? innerWidth,
    y1: box("bottom")?.top ?? page?.bottom ?? innerHeight,
  };
  const panel = box("panel");
  if (panel) {
    if (panel.width > innerWidth * 0.6) area.y1 = Math.min(area.y1, panel.top);
    else area.x1 = panel.left;
  }
  return area;
}
const middleOf = ({ x0, y0, x1, y1 }: Area): Point => ({
  x: (x0 + x1) / 2,
  y: (y0 + y1) / 2,
});
export const pageMiddle = () => {
  const { x, y } = middleOf(freeArea());
  return toPage(x, y);
};

export function zoomBy(by: number) {
  followPerson(null);
  const { x, y } = middleOf(freeArea());
  glideTo(zoomed(viewStore.getState(), by, x, y));
}

export function fit(smooth = true) {
  followPerson(null);
  const go = smooth ? glideTo : setCamera;
  const free = freeArea();
  const all = drawingArea(drawingNow(), spotsOf(drawingNow().blocks));
  const middle = middleOf(free);
  if (!all) return go({ ...middle, zoom: 1 });
  const zoom = clampZoom(
    Math.min(
      1,
      (free.x1 - free.x0 - 32) / Math.max(1, all.x1 - all.x0),
      (free.y1 - free.y0 - 40) / Math.max(1, all.y1 - all.y0),
    ),
  );
  const { x, y } = middleOf(all);
  go({ zoom, x: middle.x - x * zoom, y: middle.y - y * zoom });
}

/** Moves just enough to show a block with the one above it and the buttons around it. */
export function reveal(id: string) {
  const { blocks } = drawingNow();
  const spots = spotsOf(blocks);
  const spot = spots.get(id);
  if (!spot || useLive.getState().following) return;
  const up = spots.get(blocks.find((b) => b.id === id)?.parent ?? "");
  const free = freeArea();
  const shift = (from: number, to: number, low: number, high: number) =>
    from < low || to - from > high - low
      ? low - from
      : to > high
        ? high - to
        : 0;
  const show = (view: View, s: BlockSpot, room: number): View => {
    const half = (BLOCK.width / 2) * view.zoom + room;
    const x = s.x * view.zoom + view.x;
    const y = s.y * view.zoom + view.y;
    return {
      ...view,
      x: view.x + shift(x - half, x + half, free.x0 + 8, free.x1 - 8),
      y:
        view.y +
        shift(y - 12, y + s.h * view.zoom + room, free.y0 + 8, free.y1 - 8),
    };
  };
  const now = viewStore.getState();
  // the block itself last: when both don't fit, it is the one to see
  const to = show(up ? show(now, up, 0) : now, spot, 52);
  if (to.x !== now.x || to.y !== now.y) glideTo(to);
}

/** What this screen shows, for whoever follows it. */
export function cameraSeen(): Seen {
  const free = freeArea();
  const { zoom } = viewStore.getState();
  const { x, y } = middleOf(free);
  const at = toPage(x, y);
  return [
    "",
    Math.round(at.x),
    Math.round(at.y),
    Math.max(1, Math.round((free.x1 - free.x0) / zoom)),
    Math.max(1, Math.round((free.y1 - free.y0) / zoom)),
  ];
}

/** Keeps the screen on what the followed person sees, and tells followers when this one moves. */
export function startCamera() {
  let frame = 0;
  let last = 0;
  const lead = (now: number) => {
    frame = 0;
    const { following } = useLive.getState();
    if (!following) return;
    const seen = placeOf(following).camera;
    if (seen) {
      const [, x, y, w, h] = seen;
      const free = freeArea();
      const zoom = clampZoom(
        Math.min((free.x1 - free.x0) / w, (free.y1 - free.y0) / h),
      );
      const middle = middleOf(free);
      const to = { zoom, x: middle.x - x * zoom, y: middle.y - y * zoom };
      const c = viewStore.getState();
      const far =
        Math.hypot(to.x - c.x, to.y - c.y) +
        Math.abs(to.zoom / c.zoom - 1) * 500;
      const passed = Math.max(0, Math.min(100, now - last));
      const ease = still.matches || far < 0.5 ? 1 : 1 - Math.exp(-passed / 90);
      if (far > 0)
        setCamera({
          zoom: c.zoom + (to.zoom - c.zoom) * ease,
          x: c.x + (to.x - c.x) * ease,
          y: c.y + (to.y - c.y) * ease,
        });
    }
    last = now;
    frame = requestAnimationFrame(lead);
  };
  const stopLive = useLive.subscribe(({ following }) => {
    if (following && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(lead);
    }
  });
  const stopView = viewStore.subscribe(cameraMoved);
  return () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(flight);
    stopLive();
    stopView();
  };
}
