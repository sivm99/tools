import { branchOf, heldBy, idsWithin, placeBlock, topmost } from "$/lib/draw";

import { insertShape, link } from "../store/add";
import { edit, editBlocks } from "../store/edit";
import { drawingNow, newId, pick, pickedIds, useDraw } from "../store/state";
import { type Point, toPage } from "./camera";
import { type Under, useHand } from "./hand";
import { type Grip, pulled } from "./resize";
import { spotsOf } from "./spots";
import { allOf } from "./tell";
import { shapeBetween } from "./tools";

type Mode =
  "pan" | "pinch" | "lift" | "move" | "size" | "draw" | "erase" | "area";
/** One press, from finger down to finger up. */
export type Press = Point & {
  moved: boolean;
  /** The block or shape it began on. */
  hit: string | null;
  mode: Mode;
  /** Names the undo step it makes. */
  key: string;
  /** Where it began on the drawing, and how much of the way since then is done. */
  from: Point;
  done: Point;
  ids: ReadonlySet<string>;
  grip?: Grip;
  points: Point[];
  since: number;
  pen: boolean;
  hold?: ReturnType<typeof setTimeout>;
};

export const idAt = (el: Element | null) => {
  const { block, shape } =
    el?.closest<HTMLElement>("[data-block], [data-shape]")?.dataset ?? {};
  return block ?? shape ?? null;
};

/** Takes hold of what was pressed: a block to hang it somewhere, anything else to move it. */
export function lift(p: Press) {
  const id = p.hit!;
  const drawing = drawingNow();
  const { picked } = useDraw.getState();
  if (picked.includes(id)) p.ids = topmost(drawing.blocks, new Set(picked));
  else if (spotsOf(drawing.blocks).has(id)) {
    p.mode = "lift";
    return useHand.setState({ drag: { id, from: p.from, dx: 0, dy: 0 } });
  } else p.ids = heldBy(drawing, id);
  p.mode = "move";
  useHand.setState({ grabbed: p.ids });
}

/** Everything on the way from one point of the window to another. */
export function erase(from: Point, to: Point) {
  const { erased } = useHand.getState();
  const { blocks } = drawingNow();
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 6) || 1;
  const all = new Set(erased);
  for (let i = 0; i <= steps; i++) {
    const id = idAt(
      document.elementFromPoint(
        from.x + ((to.x - from.x) * i) / steps,
        from.y + ((to.y - from.y) * i) / steps,
      ),
    );
    if (!id || all.has(id)) continue;
    if (spotsOf(blocks).has(id))
      for (const below of branchOf(blocks, id)) all.add(below);
    else all.add(id);
  }
  if (all.size > erased.size) useHand.setState({ erased: all });
}

/** Every place the pointer was, also those between two frames: the line keeps its curves. */
export function addPoints(p: Press, e: PointerEvent) {
  for (const c of allOf(e)) {
    const at = toPage(c.clientX, c.clientY);
    const was = p.points.at(-1)!;
    const unit = toPage(1, 0).x - toPage(0, 0).x;
    if (Math.hypot(at.x - was.x, at.y - was.y) > 2 * unit) p.points.push(at);
  }
}

export function settle(id: string, to: Under | null, x: number, y: number) {
  if (to) return link(id, to.id, to.side);
  editBlocks(`place-${newId()}`, (all) => placeBlock(all, id, x, y), false);
  pick([id]);
}

export function putDown(p: Press, to: Point, even: boolean) {
  const shape = shapeBetween(p.from, to, p.points, even);
  if (shape) insertShape({ ...shape, id: newId() }, shape.kind === "sticky");
}

export function resize(p: Press, to: Point) {
  const shape = drawingNow().shapes.find((s) => s.id === p.hit);
  if (!shape || !p.grip) return;
  const change = pulled(shape, p.grip, to.x, to.y);
  edit(p.key, (d) => ({
    ...d,
    shapes: d.shapes.map((s) => (s.id === shape.id ? { ...s, ...change } : s)),
  }));
}

export function pickArea(p: Press, to: Point, more: boolean) {
  const found = idsWithin(drawingNow(), {
    x0: Math.min(p.from.x, to.x),
    x1: Math.max(p.from.x, to.x),
    y0: Math.min(p.from.y, to.y),
    y1: Math.max(p.from.y, to.y),
  });
  pick([...new Set([...(more ? pickedIds() : []), ...found])]);
}
