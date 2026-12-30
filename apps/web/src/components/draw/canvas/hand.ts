import {
  BLOCK,
  type Block,
  blockTitle,
  canHold,
  type Shape,
  type Side,
  type Spot,
} from "$/lib/draw";
import { create } from "zustand";

import { drawingNow, useDraw } from "../store/state";
import type { Point } from "./camera";
import { branchNow, spotsOf, treeLook } from "./spots";

export type Under = { id: string; side: Side };
type Hand = {
  /** A block on its way to another place, with everything below it. */
  drag: { id: string; from: Point; dx: number; dy: number } | null;
  /** A piece from the toolbar on its way to the drawing, and the point it is held at. */
  carry: { block: Block; at: Point } | null;
  /** The block it would hang under if it were let go now. */
  over: Under | null;
  /** The shape being drawn. */
  draft: { shape: Shape; from: Point; since: number } | null;
  /** The area being picked. */
  area: { a: Point; b: Point } | null;
  /** What the eraser touched. */
  erased: ReadonlySet<string>;
  /** Shapes and trees being moved. */
  grabbed: ReadonlySet<string>;
};
export const NONE: ReadonlySet<string> = new Set();
const EMPTY: Hand = {
  drag: null,
  carry: null,
  over: null,
  draft: null,
  area: null,
  erased: NONE,
  grabbed: NONE,
};
/** What is in the hand right now, and nothing that stays. */
export const useHand = create<Hand>()(() => EMPTY);
export const letGo = () => useHand.setState(EMPTY);

/** A carried piece hangs a little above the pointer, so its top shows under a finger. */
export const GRIP = 40;
/** How near a block a loose piece must come to join it. */
const NEAR = 250;

/** What moves with the hand: the block being dragged, or the one waiting for a tap. */
export function liftedBranch() {
  const { blocks } = drawingNow();
  const id = useHand.getState().drag?.id ?? useDraw.getState().moving;
  return id && spotsOf(blocks).has(id) ? branchNow(blocks, id) : NONE;
}

/**
 * The block a piece would hang under, and on which side. `reach`: being near is
 * enough. A piece that already has a line must be dropped on a block, so it can
 * still be put anywhere.
 */
export function under(p: Point, reach: boolean): Under | null {
  const { blocks } = drawingNow();
  const spots = spotsOf(blocks);
  const lifted = liftedBranch();
  const half = BLOCK.width / 2;
  let best: Under | null = null;
  let nearest = NEAR;
  for (const block of blocks.toReversed()) {
    if (lifted.has(block.id) || !canHold(block)) continue;
    const s = spots.get(block.id)!;
    const x = p.x - s.x;
    const across = treeLook(blocks, block.id).flow === "across";
    const sideAt = (edge: number): Side =>
      across
        ? x < 0
          ? "left"
          : "right"
        : x < -edge
          ? "left"
          : x > edge
            ? "right"
            : "below";
    if (Math.abs(x) <= half && p.y >= s.y && p.y <= s.y + s.h)
      return { id: block.id, side: sideAt(BLOCK.width / 6) };
    if (!reach) continue;
    const far = across
      ? Math.hypot(Math.abs(x) - half, p.y - s.y - s.h / 2)
      : Math.hypot(x, p.y - s.y - s.h);
    if ((!across && p.y < s.y) || far >= nearest) continue;
    nearest = far;
    best = { id: block.id, side: sideAt(50) };
  }
  return best;
}

const same = (a: Under | null, b: Under | null) =>
  a?.id === b?.id && a?.side === b?.side;
function aim(next: Under | null) {
  const { over } = useHand.getState();
  return same(over, next) ? over : next;
}
export function carryTo(block: Block, at: Point) {
  useHand.setState({ carry: { block, at }, over: aim(under(at, true)) });
}
export function dragTo(p: Point) {
  const { drag } = useHand.getState();
  if (!drag) return;
  const block = drawingNow().blocks.find((b) => b.id === drag.id);
  // someone else may remove a block while it is in the hand here
  if (!block) return letGo();
  useHand.setState({
    drag: { ...drag, dx: p.x - drag.from.x, dy: p.y - drag.from.y },
    over: aim(under(p, block.parent === null)),
  });
}

const whole = ({ x, y }: Point): [number, number] => [
  Math.round(x),
  Math.round(y),
];
/** For the others in the room: with their copy of the pointer they know where it is. */
export function hold(): Spot["carry"] {
  const { drag, carry, draft, over } = useHand.getState();
  const above = over?.id ?? null;
  const dragged =
    drag && drawingNow().blocks.find((block) => block.id === drag.id);
  if (dragged)
    return {
      label: blockTitle(dragged),
      block: dragged.id,
      over: above,
      from: whole(drag.from),
    };
  if (carry)
    return { label: blockTitle(carry.block), block: null, over: above };
  if (!draft) return null;
  const { kind, size, color, fill, line, font, align } = draft.shape;
  return {
    label: kind,
    block: null,
    over: null,
    from: whole(draft.from),
    since: Math.round(draft.since),
    style: { size, color, fill, line, font, align },
  };
}
