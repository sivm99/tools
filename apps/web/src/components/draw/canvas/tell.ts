import { viewStore } from "@/stores/view-store";

import { useLive } from "../live/people";
import { pointAt } from "../live/presence";
import { type Point, toPage } from "./camera";
import { isPressing } from "./gestures";
import { useHand } from "./hand";

/** Where the pointer was since the last event: browsers report once a frame and keep the rest here. */
export function allOf(e: PointerEvent): PointerEvent[] {
  const all = e.getCoalescedEvents?.() ?? [];
  return all.length > 0 ? all : [e];
}

/**
 * Tells the others where the pointer is. It may move over the page while the page stands still, and
 * the other way round.
 */
export function startTelling(page: HTMLElement) {
  let hand: Point | null = null;
  /** The way there since it was last told. */
  let way: (Point & { t: number })[] = [];
  let frame = 0;

  const tell = () => {
    const passed = way;
    way = [];
    if (useLive.getState().status !== "on") return;
    // over a panel it is no longer on the drawing, unless it holds something
    const busy = isPressing() || useHand.getState().carry;
    if (
      !hand ||
      (!busy && !page.contains(document.elementFromPoint(hand.x, hand.y)))
    )
      return pointAt(null);
    const say = (p: Point, t?: number) => {
      const { x, y } = toPage(p.x, p.y);
      pointAt(["", Math.round(x), Math.round(y)], t);
    };
    for (const p of passed) say(p, p.t);
    // the page may have moved under a pointer that stands still
    if (passed.length === 0) say(hand);
  };
  const soon = () => {
    if (useLive.getState().status !== "on") return;
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      tell();
    });
  };
  const onMove = (e: PointerEvent) => {
    hand = { x: e.clientX, y: e.clientY };
    if (useLive.getState().status !== "on") return;
    for (const c of allOf(e))
      way.push({ x: c.clientX, y: c.clientY, t: c.timeStamp });
    soon();
  };
  const onEnd = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    hand = null;
    soon();
  };

  const stop = new AbortController();
  const { signal } = stop;
  // what lies between the last frame and lifting the hand belongs to the line too
  window.addEventListener("pointerup", () => hand && way.length > 0 && tell(), {
    signal,
    capture: true,
  });
  window.addEventListener("pointermove", onMove, { signal });
  window.addEventListener("pointerdown", onMove, { signal });
  window.addEventListener("pointerup", onEnd, { signal });
  window.addEventListener("pointercancel", onEnd, { signal });
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      hand = null;
      soon();
    },
    { signal },
  );
  const stopView = viewStore.subscribe(soon);
  return () => {
    cancelAnimationFrame(frame);
    pointAt(null);
    stop.abort();
    stopView();
  };
}
