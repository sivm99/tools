import {
  apply,
  type Block,
  type Drawing,
  DRAWING_LIMITS,
  makeRoom,
  type Op,
  repairDrawing,
  type Shape,
  topOf,
  type TreeLook,
} from "$/lib/draw";

import { setFile } from "./files";
import { newId, notify, stillThere, useDraw } from "./state";

const { getState: get, setState: set } = useDraw;

export function locked() {
  const { viewing, file, joined } = get();
  if (file.saved?.live && !joined) {
    notify("Still connecting to the others. Try again in a moment.");
    return true;
  }
  return viewing;
}

/** A key that starts with "hold" is one undo step however long it takes: the hand hasn't let go. */
export function edit(key: string, change: (drawing: Drawing) => Drawing) {
  if (locked()) return;
  const s = get();
  const drawing = change(s.file.drawing);
  if (drawing === s.file.drawing) return;
  const now = Date.now();
  const same =
    key === s.lastEdit.key &&
    (now - s.lastEdit.at < 900 || key.startsWith("hold"));
  set({
    past: same ? s.past : [...s.past.slice(-100), s.file.drawing],
    future: [],
    lastEdit: { key, at: now },
  });
  setFile({ ...s.file, drawing, changed: true });
}

/** `push`: other trees step aside when one grows into them. */
export const editBlocks = (
  key: string,
  change: (blocks: Block[]) => Block[],
  push = true,
) =>
  edit(key, (d) => {
    const blocks = change(d.blocks);
    if (blocks === d.blocks) return d;
    return push ? makeRoom(d, { ...d, blocks }) : { ...d, blocks };
  });

export const setTitle = (title: string) =>
  edit("title", (d) => ({ ...d, title }));

export const editBlock = (id: string, change: Partial<Block>) =>
  editBlocks(`${id}-${Object.keys(change).join()}`, (blocks) =>
    blocks.map((b) => (b.id === id ? { ...b, ...change } : b)),
  );

/** The line style and the direction belong to the whole tree: its top block keeps them. */
export function editTree(id: string, change: Partial<TreeLook>) {
  const top = topOf(get().file.drawing.blocks, id);
  if (!top) return;
  // what was dragged out of place was dragged for the other direction
  const turned = change.flow !== undefined && change.flow !== top.flow;
  editBlocks(`tree-${newId()}`, (blocks) =>
    blocks.map((b) => {
      if (b.id === top.id) return { ...b, ...change };
      return turned && topOf(blocks, b.id)?.id === top.id
        ? { ...b, dx: 0, dy: 0 }
        : b;
    }),
  );
}

export const editShape = (
  id: string,
  change: Partial<Shape>,
  key = Object.keys(change).join(),
) =>
  edit(`${id}-${key}`, (d) => ({
    ...d,
    shapes: d.shapes.map((s) => (s.id === id ? { ...s, ...change } : s)),
  }));

function step(from: "past" | "future", to: "past" | "future") {
  const s = get();
  const before = s[from].at(-1);
  if (!before || locked()) return;
  // others may have changed it since: settle clashes as the server would
  const drawing = s.file.saved?.live
    ? (repairDrawing(before) ?? s.file.drawing)
    : before;
  set({
    [from]: s[from].slice(0, -1),
    [to]: [...s[to], s.file.drawing],
    lastEdit: { key: "", at: 0 },
    ...stillThere(drawing),
  });
  setFile({ ...s.file, drawing, changed: true });
}
export const undo = () => step("past", "future");
export const redo = () => step("future", "past");

/**
 * Takes in what others changed. `ops` are their changes: they go into the undo
 * steps too, so undo only takes back what was done here.
 */
export function adopt(drawing: Drawing, ops: readonly Op[]) {
  const s = get();
  const rebased = (all: Drawing[]) =>
    ops.length > 0 ? all.map((d) => apply(d, ops)) : all;
  set({
    past: rebased(s.past),
    future: rebased(s.future),
    ...stillThere(drawing),
  });
  setFile({ ...s.file, drawing });
}

/** Says so when there is no room for this many more. */
export function isFull(blocks: number, shapes = 0) {
  const { drawing } = get().file;
  if (blocks > 0 && drawing.blocks.length + blocks > DRAWING_LIMITS.blocks) {
    notify(`A drawing can have up to ${DRAWING_LIMITS.blocks} blocks.`);
    return true;
  }
  if (shapes > 0 && drawing.shapes.length + shapes > DRAWING_LIMITS.shapes) {
    notify(
      `A drawing can have up to ${DRAWING_LIMITS.shapes.toLocaleString()} shapes and lines.`,
    );
    return true;
  }
  return false;
}
