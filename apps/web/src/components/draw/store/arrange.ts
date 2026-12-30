import {
  type Block,
  copyBlock,
  heldBy,
  makeRoom,
  removeBlock,
  type Shape,
  shapeArea,
  shift,
  type Style,
  topmost,
} from "$/lib/draw";

import { loadFace } from "../look/fonts";
import { wordsWidth } from "../look/measure";
import { textSize } from "../look/outline";
import { edit, isFull, locked } from "./edit";
import {
  drawingNow,
  newId,
  nothing,
  notify,
  pick,
  pickedIds,
  useDraw,
} from "./state";

const { setState: set } = useDraw;

/** For what is picked, and for whatever is drawn next. */
export async function setStyle(change: Partial<Style>) {
  // free words take as much room as their font needs, so it has to be here first
  if (change.font) await loadFace(change.font);
  set((s) => ({ style: { ...s.style, ...change } }));
  const ids = new Set(pickedIds());
  if (ids.size === 0) return;
  const { color, size } = change;
  edit(`style-${Object.keys(change).join()}-${[...ids].join()}`, (d) => ({
    ...d,
    blocks: color
      ? d.blocks.map((b) => (ids.has(b.id) ? { ...b, color } : b))
      : d.blocks,
    shapes: d.shapes.map((s) => {
      if (!ids.has(s.id)) return s;
      const next = { ...s, ...change };
      if (s.kind !== "text" || (!size && !change.font)) return next;
      const by = size ? textSize(size) / textSize(s.size) : 1;
      return { ...next, w: wordsWidth(next), h: Math.round(s.h * by) };
    }),
  }));
}

/** Moves what is picked by so much; `ids` must be the topmost ones. */
export const moveBy = (
  key: string,
  ids: ReadonlySet<string>,
  dx: number,
  dy: number,
) => edit(key, (d) => shift(d, ids, dx, dy));

export function nudge(dx: number, dy: number) {
  const ids = pickedIds();
  if (ids.length === 0) return;
  const tops = topmost(drawingNow().blocks, new Set(ids));
  moveBy(`nudge-${ids.join()}`, tops, dx, dy);
}

/** For Move without dragging: the middle of the shape goes to this point. */
export function centreAt(id: string, x: number, y: number) {
  const drawing = drawingNow();
  const shape = drawing.shapes.find((s) => s.id === id);
  if (!shape) return;
  const { x0, x1, y0, y1 } = shapeArea(shape);
  moveBy(
    `place-${newId()}`,
    heldBy(drawing, id),
    Math.round(x - (x0 + x1) / 2),
    Math.round(y - (y0 + y1) / 2),
  );
  pick([id]);
}

export function putInOrder(ids: readonly string[], to: "front" | "back") {
  edit(`order-${newId()}`, (d) => {
    const moved = d.shapes.filter((s) => ids.includes(s.id));
    const rest = d.shapes.filter((s) => !ids.includes(s.id));
    return {
      ...d,
      shapes: to === "front" ? [...rest, ...moved] : [...moved, ...rest],
    };
  });
}

/** Blocks go with everything below them. */
export function removeAll(ids: readonly string[]) {
  if (ids.length === 0 || locked()) return;
  const drawing = drawingNow();
  const only =
    ids.length === 1 ? drawing.blocks.find((b) => b.id === ids[0]) : undefined;
  let { blocks } = drawing;
  for (const id of ids)
    if (blocks.some((b) => b.id === id)) blocks = removeBlock(blocks, id);
  const shapes = drawing.shapes.filter((s) => !ids.includes(s.id));
  const gone =
    drawing.blocks.length +
    drawing.shapes.length -
    blocks.length -
    shapes.length;
  if (gone === 0) return;
  edit(`remove-${newId()}`, (d) => ({ ...d, blocks, shapes }));
  // removing one block after another walks up the branch
  set({ ...nothing, selected: only?.parent ?? null });
  if (gone > 1) notify(`${gone} things removed. Undo brings them back.`);
}

/** A second copy of each, with everything below a block. */
export function copyAll(ids: readonly string[]) {
  const drawing = drawingNow();
  const tops = topmost(drawing.blocks, new Set(ids));
  let { blocks } = drawing;
  const made: string[] = [];
  for (const b of drawing.blocks) {
    if (!tops.has(b.id)) continue;
    // the first new name goes to the block itself
    let first = "";
    blocks = copyBlock(blocks, b.id, () => {
      const id = newId();
      first ||= id;
      return id;
    });
    made.push(first);
  }
  const shapes = drawing.shapes
    .filter((s) => ids.includes(s.id))
    .map((s) => ({ ...s, id: newId(), x: s.x + 24, y: s.y + 24 }));
  putIn(blocks.slice(drawing.blocks.length), shapes, made);
}

/** Adds things that are ready to stand on the page, and picks them. */
export function putIn(
  blocks: readonly Block[],
  shapes: readonly Shape[],
  tops: readonly string[],
) {
  if (isFull(blocks.length, shapes.length) || locked()) return;
  edit(`copy-${newId()}`, (d) =>
    makeRoom(d, {
      ...d,
      blocks: [...d.blocks, ...blocks],
      shapes: [...d.shapes, ...shapes],
    }),
  );
  pick([...tops, ...shapes.map((s) => s.id)]);
}
