import { canHold, newShape } from "$/lib/draw";

import { insertShape } from "../store/add";
import { centreAt } from "../store/arrange";
import {
  drawingNow,
  newId,
  notify,
  pick,
  pickedIds,
  useDraw,
} from "../store/state";
import { type Point, toPage } from "./camera";
import { canType } from "./can-type";
import { liftedBranch, under } from "./hand";
import { type Press, settle } from "./press";
import { spotsOf } from "./spots";

let last = { id: "", at: 0 };

/** The second half of Move: a tap on the new place. */
function putThere(id: string, hit: string | null, at: Point) {
  const { blocks } = drawingNow();
  if (!spotsOf(blocks).has(id)) return centreAt(id, at.x, at.y);
  if (hit && liftedBranch().has(hit)) return useDraw.setState({ moving: null });
  const block = blocks.find((b) => b.id === hit);
  if (block && !canHold(block))
    return notify("Nothing can hang under a note. Pick a block or a person.");
  const to = under(at, false);
  useDraw.setState({ moving: null });
  settle(id, to, at.x, at.y);
}

/** Starts typing at a point of the page. */
export function write(at: Point, heading: boolean) {
  const { style } = useDraw.getState();
  const big = style.size === "l" || style.size === "xl";
  const size = heading
    ? style.size === "xl"
      ? "xl"
      : "l"
    : big
      ? "m"
      : style.size;
  insertShape(
    newShape(newId(), "text", at.x, at.y - (heading ? 24 : 14), {
      ...style,
      size,
    }),
    true,
  );
}

/** A press that didn't move. */
export function tap(p: Press, e: PointerEvent) {
  const { moving, tool, viewing } = useDraw.getState();
  const at = toPage(p.x, p.y);
  if (moving) return putThere(moving, p.hit, at);
  if (tool === "heading" || tool === "text")
    return write(at, tool === "heading");
  const id = p.hit ?? "";
  const again = last.id === id && e.timeStamp - last.at < 350;
  last = { id, at: again ? 0 : e.timeStamp };
  if (e.shiftKey && p.hit) {
    const ids = pickedIds();
    return pick(
      ids.includes(p.hit) ? ids.filter((x) => x !== p.hit) : [...ids, p.hit],
    );
  }
  pick(p.hit ? [p.hit] : []);
  if (!again || viewing) return;
  if (!p.hit) {
    if (e.pointerType !== "touch") write(at, false);
    return;
  }
  const shape = drawingNow().shapes.find((s) => s.id === p.hit);
  if (!shape || canType(shape)) useDraw.setState({ editing: p.hit });
}
