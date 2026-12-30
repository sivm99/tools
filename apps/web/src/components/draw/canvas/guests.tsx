import { newShape, type Shape, type Spot } from "$/lib/draw";
import { useEffect, useRef } from "react";

import { viewStore } from "@/stores/view-store";

import { placeOf, spots, spotWatchers, useLive } from "../live/people";
import { colorOf } from "../look/colors";
import {
  dashes,
  fillOf,
  inkWidth,
  linePath,
  MARKER,
  shapePath,
} from "../look/outline";
import type { Point } from "./camera";
import { branchFor, forgetBranches, setPulls } from "./guests-hand";
import { PointerMark } from "./pointer-mark";
import { personColor, type Ring, useRings } from "./rings";

/** What someone is drawing, before it is there: it looks as it will when they let go. */
function drawDraft(
  path: Element,
  carry: NonNullable<Spot["carry"]>,
  way: Point[],
) {
  const [first, last] = [way[0]!, way.at(-1)!];
  const s = newShape("", carry.label as Shape["kind"], 0, 0, {
    ...carry.style,
    w: last.x - first.x,
    h: last.y - first.y,
  });
  const free = s.kind === "pen" || s.kind === "marker";
  let [x, y] = free ? [0, 0] : [first.x, first.y];
  if (!free && s.kind !== "arrow" && s.kind !== "line") {
    [x, y] = [Math.min(first.x, last.x), Math.min(first.y, last.y)];
    [s.w, s.h] = [Math.abs(s.w), Math.abs(s.h)];
  }
  const attributes = {
    d: free ? linePath(way.flatMap((p) => [p.x, p.y])) : shapePath(s),
    transform: `translate(${x} ${y})`,
    stroke: colorOf(s.color),
    "stroke-width": inkWidth(s),
    "stroke-dasharray": dashes(s) ?? "none",
    fill: fillOf(s),
    opacity: s.kind === "marker" ? MARKER : 1,
  };
  for (const [name, value] of Object.entries(attributes))
    path.setAttribute(name, String(value));
}

/** Plays the others' pointers back on `box`, one part of it for each of them. */
function startGuests(box: HTMLElement) {
  const { people } = useLive.getState();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const part = (id: string, name: string) =>
    box.querySelector<HTMLElement>(`[data-${name}="${id}"]`)!;
  const parts = people.map((p) => ({
    p,
    pointer: part(p.id, "pointer"),
    chip: part(p.id, "carry"),
    draft: part(p.id, "draft"),
  }));
  const page = box.querySelector("[data-page]")!;
  let frame = 0;

  const draw = (now: number) => {
    const view = viewStore.getState();
    page.setAttribute(
      "transform",
      `translate(${view.x} ${view.y}) scale(${view.zoom})`,
    );
    let busy = false;
    const pulls: Parameters<typeof setPulls>[0] = [];
    for (const { p, pointer, draft } of parts) {
      const spot = spots.get(p.id);
      const time = still.matches
        ? Number.POSITIVE_INFINITY
        : (spot?.trail.time(now) ?? 0);
      const shown = spot?.trail.at(time);
      // until they move, all that is known is where they were when we came
      const at = spot?.trail.empty ? spot.at : shown?.at;
      if (shown?.moving) busy = true;
      pointer.hidden = !at;
      if (at)
        pointer.style.transform = `translate(${at[1] * view.zoom + view.x}px, ${at[2] * view.zoom + view.y}px)`;
      const carry = spot?.carry;
      const from = carry?.from;
      if (carry?.block && from && at)
        pulls.push({
          ids: branchFor(p.id, carry.block),
          dx: at[1] - from[0],
          dy: at[2] - from[1],
        });
      spot?.trail.forget(now, carry?.since);
      if (!carry || carry.block || !from || carry.since === undefined) {
        draft.removeAttribute("d");
        continue;
      }
      const way = spot!.trail
        .between(carry.since, time)
        .map(([, x, y]) => ({ x, y }));
      if (at) way.push({ x: at[1], y: at[2] });
      drawDraft(draft, carry, [{ x: from[0], y: from[1] }, ...way]);
    }
    setPulls(pulls);
    return busy;
  };
  const run = (now: number) => {
    frame = draw(now) ? requestAnimationFrame(run) : 0;
  };

  let ringsWere = "";
  const wake = () => {
    const rings: Record<string, Ring> = {};
    for (const { p, chip } of parts) {
      const { selected, carry } = placeOf(p.id);
      const ring = { color: personColor(p.color), name: p.name };
      if (selected) rings[selected] ??= ring;
      if (carry?.over) rings[carry.over] ??= ring;
      chip.hidden = !carry || carry.from !== undefined;
      chip.textContent = carry?.label ?? "";
    }
    const now = JSON.stringify(rings);
    if (now !== ringsWere) {
      ringsWere = now;
      useRings.setState(rings, true);
    }
    frame ||= requestAnimationFrame(run);
  };
  // in the same frame as the page, or the pointers would trail behind it
  const stopView = viewStore.subscribe(() => {
    if (draw(performance.now())) frame ||= requestAnimationFrame(run);
  });
  spotWatchers.add(wake);
  wake();
  return () => {
    cancelAnimationFrame(frame);
    stopView();
    spotWatchers.delete(wake);
    forgetBranches();
    useRings.setState({}, true);
    setPulls([]);
  };
}

/**
 * Everyone else's pointer and what is in their hand. It lies over the drawing and
 * not inside it, so a pointer keeps its size at every zoom. A moving pointer
 * never renders the page again.
 */
export function Guests() {
  const people = useLive((s) => s.people);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (people.length > 0) return startGuests(box.current!);
  }, [people]);
  return (
    <div
      ref={box}
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden text-xs font-semibold text-white"
    >
      <svg className="absolute inset-0 size-full">
        <g data-page strokeLinecap="round" strokeLinejoin="round">
          {people.map((p) => (
            <path key={p.id} data-draft={p.id} />
          ))}
        </g>
      </svg>
      {people.map((p) => (
        <div
          key={p.id}
          hidden
          className="absolute top-0 left-0 will-change-transform"
          data-pointer={p.id}
        >
          <PointerMark color={personColor(p.color)} name={p.name} />
          <span
            hidden
            className="absolute top-11 left-3.5 w-max max-w-40 truncate rounded-lg border-2 bg-surface px-2.5 py-1 text-[13px] text-fg shadow-xl"
            data-carry={p.id}
            style={{ borderColor: personColor(p.color) }}
          />
        </div>
      ))}
    </div>
  );
}
