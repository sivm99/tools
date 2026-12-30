import { useCallback, useRef } from "react";

import { flip } from "./flip";
import { move } from "./organize-model";

type Options = {
  onOrder: (ids: string[]) => void;
  /** Everything that travels with the grabbed tile. */
  group?: (id: string) => string[];
};

const HOLD_MS = 280;
const EDGE = 90;

/**
 * Drag to reorder inside a grid of `[data-id]` tiles. A `[data-grab]` part starts a drag at once;
 * `[data-grab="hold"]` does so for a mouse, and after a short hold for a finger, so the page still scrolls.
 */
function attach(list: HTMLElement, options: () => Options) {
  const stop = new AbortController();
  const { signal } = stop;
  let end: (() => void) | null = null;

  list.addEventListener(
    "pointerdown",
    (down) => {
      const target = down.target as Element;
      const grab = target.closest<HTMLElement>("[data-grab]");
      const tile = target.closest<HTMLElement>("[data-id]");
      if (end || !grab || !tile || down.button !== 0) return;
      if (target.closest("form")) return;
      const waits =
        down.pointerType === "touch" && grab.dataset.grab === "hold";
      const gesture = new AbortController();
      const on = { signal: gesture.signal };
      let drag: ReturnType<typeof lift> | null = null;
      const begin = () => {
        drag ??= lift(list, tile, down, options());
      };
      const timer = waits ? setTimeout(begin, HOLD_MS) : 0;
      const finish = (keep: boolean) => {
        clearTimeout(timer);
        gesture.abort();
        end = null;
        drag?.drop(keep);
        if (drag) swallowClick();
      };
      end = () => finish(false);

      window.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerId !== down.pointerId) return;
          const far =
            Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 6;
          if (!drag && far) {
            if (waits) return finish(false);
            begin();
          }
          drag?.to(e.clientX, e.clientY);
        },
        on,
      );
      window.addEventListener("pointerup", () => finish(true), on);
      window.addEventListener("pointercancel", () => finish(false), on);
      window.addEventListener(
        "keydown",
        (e) => e.key === "Escape" && finish(false),
        on,
      );
      window.addEventListener(
        "touchmove",
        (e) => drag && e.cancelable && e.preventDefault(),
        { ...on, passive: false },
      );
    },
    { signal },
  );
  list.addEventListener("contextmenu", (e) => end && e.preventDefault(), {
    signal,
  });
  list.addEventListener("dragstart", (e) => e.preventDefault(), { signal });
  return () => {
    end?.();
    stop.abort();
  };
}

function swallowClick() {
  const stop = new AbortController();
  window.addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true, signal: stop.signal },
  );
  setTimeout(() => stop.abort(), 50);
}

function lift(
  list: HTMLElement,
  tile: HTMLElement,
  down: PointerEvent,
  { onOrder, group }: Options,
) {
  const tiles = [...list.querySelectorAll<HTMLElement>("[data-id]")];
  const ids = tiles.map((t) => t.dataset.id!);
  const id = tile.dataset.id!;
  const taken = group?.(id) ?? [id];
  const spots = tiles.map((t) => {
    const box = t.getBoundingClientRect();
    return {
      x: box.left + window.scrollX,
      y: box.top + window.scrollY,
      w: box.width,
      h: box.height,
    };
  });
  const home = spots[ids.indexOf(id)]!;
  const start = {
    x: down.clientX + window.scrollX,
    y: down.clientY + window.scrollY,
  };
  const pointer = { x: down.clientX, y: down.clientY };
  let order = ids;
  let frame = 0;
  const step = () => {
    const { y } = pointer;
    const speed =
      y < EDGE ? y - EDGE : Math.max(0, y - window.innerHeight + EDGE);
    if (speed) {
      window.scrollBy({ top: speed / 5, behavior: "instant" });
      place();
    }
    frame = requestAnimationFrame(step);
  };

  function place() {
    const x = pointer.x + window.scrollX;
    const y = pointer.y + window.scrollY;
    let to = 0;
    let best = Number.POSITIVE_INFINITY;
    for (const [i, spot] of spots.entries()) {
      const away = Math.hypot(spot.x + spot.w / 2 - x, spot.y + spot.h / 2 - y);
      if (away < best) [best, to] = [away, i];
    }
    order = move(ids, taken, to);
    const slot = new Map(order.map((name, i) => [name, spots[i]!]));
    let depth = 0;
    for (const [i, t] of tiles.entries()) {
      const from = spots[i]!;
      const isTaken = taken.includes(ids[i]!);
      const dx = home.x + x - start.x;
      const dy = home.y + y - start.y;
      const shift = t === tile || !isTaken ? 0 : Math.min(++depth, 3) * 5;
      const at = isTaken
        ? { x: dx + shift, y: dy + shift }
        : slot.get(ids[i]!)!;
      t.style.translate = `${at.x - from.x}px ${at.y - from.y}px`;
    }
  }

  list.dataset.sorting = "";
  for (const [i, t] of tiles.entries())
    if (taken.includes(ids[i]!))
      t.dataset.lifted = t === tile ? "front" : "behind";
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8);
  frame = requestAnimationFrame(step);

  return {
    to(x: number, y: number) {
      Object.assign(pointer, { x, y });
      place();
    },
    drop(keep: boolean) {
      cancelAnimationFrame(frame);
      flip(list, () => {
        delete list.dataset.sorting;
        for (const t of tiles) {
          t.style.translate = "";
          delete t.dataset.lifted;
        }
        if (keep && order.some((name, i) => name !== ids[i])) onOrder(order);
      });
    },
  };
}

/** Put `ref` on the grid. `glide` makes a change with the tiles moving to their new places. */
export function useSortable(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const list = useRef<HTMLElement | null>(null);
  const ref = useCallback((node: HTMLElement | null) => {
    list.current = node;
    if (node) return attach(node, () => latest.current);
  }, []);
  return { ref, glide: (change: () => void) => flip(list.current, change) };
}
