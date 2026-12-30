import {
  type Block,
  type BlockKind,
  canHold,
  freePlace,
  freeSide,
  linkBlock,
  newBlock,
  placeBlock,
  type Shape,
  type Side,
  topOf,
} from "$/lib/draw";

import { edit, editBlocks, isFull, locked } from "./edit";
import { drawingNow, newId, nothing, pick, stillThere, useDraw } from "./state";

const { getState: get, setState: set } = useDraw;

/** Puts in a block made elsewhere. One without a parent stands at the given point. */
export function insert(block: Block, x?: number, y?: number) {
  if (isFull(1) || locked()) return;
  editBlocks(`add-${block.id}`, (blocks) => {
    const all = [...blocks, block];
    return x === undefined || y === undefined
      ? all
      : placeBlock(all, block.id, x, y);
  });
  set({ ...nothing, tool: "select", selected: block.id, editing: block.id });
}

/** The side a new block goes to when nobody chose one. */
function usualSide(blocks: readonly Block[], parent: string): Side {
  const top = topOf(blocks, parent);
  if (top?.flow !== "across") return "below";
  if (top.id === parent) return freeSide(blocks, parent);
  let at = blocks.find((b) => b.id === parent);
  while (at && at.parent !== top.id)
    at = blocks.find((b) => b.id === at?.parent);
  return at?.side === "left" ? "left" : "right";
}

/** Adds a block under another one; without a parent it stands on its own, beside everything. */
export function add(kind: BlockKind, parent: string | null, side?: Side) {
  const drawing = drawingNow();
  if (parent === null) {
    const { x, y } = freePlace(drawing);
    return insert(newBlock(newId(), kind), x, y);
  }
  insert(
    newBlock(newId(), kind, parent, side ?? usualSide(drawing.blocks, parent)),
  );
}

/** Under the selected block, or beside it when nothing can hang under it. */
export function addToSelected(kind: BlockKind) {
  const at = drawingNow().blocks.find((b) => b.id === get().selected);
  add(kind, at ? (canHold(at) ? at.id : at.parent) : null);
}
/** The next one at the same height, for typing a list of them. */
export function addBeside(id: string) {
  const at = drawingNow().blocks.find((b) => b.id === id);
  if (at) add(at.kind, at.parent, at.parent === null ? undefined : at.side);
}

export function link(id: string, parent: string, side: Side) {
  editBlocks(`link-${newId()}`, (blocks) =>
    linkBlock(blocks, id, parent, side),
  );
  pick([id]);
}

/** Whole trees made elsewhere, such as from a template. */
export function insertTree(blocks: Block[]) {
  if (isFull(blocks.length) || locked()) return false;
  edit(`tree-${newId()}`, (d) => ({ ...d, blocks: [...d.blocks, ...blocks] }));
  set({ ...nothing, tool: "select" });
  return true;
}

/** Pen and marker stay in the hand for the next line; the other tools go back to selecting. */
export function insertShape(shape: Shape, type = false) {
  if (isFull(0, 1) || locked()) return;
  edit(`add-${shape.id}`, (d) => ({ ...d, shapes: [...d.shapes, shape] }));
  if (shape.kind === "pen" || shape.kind === "marker") return;
  set({
    ...nothing,
    tool: "select",
    selected: shape.id,
    editing: type ? shape.id : null,
  });
}

/** Ends typing. Words that were never written leave nothing behind. */
export function stopTyping() {
  const { editing } = get();
  if (editing === null) return;
  set({ editing: null });
  const shape = drawingNow().shapes.find((s) => s.id === editing);
  if (shape?.kind !== "text" || shape.text.trim() !== "") return;
  edit(`${editing}-text`, (d) => ({
    ...d,
    shapes: d.shapes.filter((s) => s !== shape),
  }));
  set(stillThere(drawingNow()));
}
