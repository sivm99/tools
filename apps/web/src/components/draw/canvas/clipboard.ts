import {
  type Block,
  branchOf,
  layoutDrawing,
  newShape,
  type Shape,
  shapeArea,
  structures,
  topmost,
  unlinkBlock,
  zBlock,
  zShape,
} from "$/lib/draw";
import { z } from "zod";

import { measure } from "../look/measure";
import { textSize, textWeight } from "../look/outline";
import { putIn, removeAll } from "../store/arrange";
import { drawingNow, newId, notify, pickedIds, useDraw } from "../store/state";
import { pageMiddle, type Point, toPage } from "./camera";

const TYPE = "application/x-tools-draw";
const zPieces = z.object({
  blocks: z.array(zBlock).max(500),
  shapes: z.array(zShape).max(1500),
});
type Pieces = z.infer<typeof zPieces>;

/** Kept here too: on a phone there is no copy key, only the menu. */
let held: Pieces | null = null;
export const hasPieces = () => held !== null;

/** What is picked, with every tree standing on its own. */
function picked(): Pieces | null {
  const { blocks, shapes } = drawingNow();
  const ids = new Set(pickedIds());
  const out: Block[] = [];
  for (const id of topmost(blocks, ids)) {
    if (!blocks.some((b) => b.id === id)) continue;
    const branch = branchOf(blocks, id);
    out.push(...unlinkBlock(blocks, id).filter((b) => branch.has(b.id)));
  }
  const some = shapes.filter((s) => ids.has(s.id));
  return out.length + some.length > 0 ? { blocks: out, shapes: some } : null;
}
export function copyPicked() {
  held = picked() ?? held;
  return held;
}

/** With names of their own, and their middle at a point. */
function place({ blocks, shapes }: Pieces, at: Point) {
  const areas = [
    ...structures(blocks, layoutDrawing(blocks)).values(),
    ...shapes.map(shapeArea),
  ];
  const x =
    (Math.min(...areas.map((a) => a.x0)) +
      Math.max(...areas.map((a) => a.x1))) /
    2;
  const y =
    (Math.min(...areas.map((a) => a.y0)) +
      Math.max(...areas.map((a) => a.y1))) /
    2;
  const [dx, dy] = [Math.round(at.x - x), Math.round(at.y - y)];
  const names = new Map(blocks.map((b) => [b.id, newId()]));
  const fresh = blocks.map((b): Block => {
    const id = names.get(b.id)!;
    return b.parent === null
      ? { ...b, id, dx: b.dx + dx, dy: b.dy + dy }
      : { ...b, id, parent: names.get(b.parent)! };
  });
  putIn(
    fresh,
    shapes.map((s) => ({ ...s, id: newId(), x: s.x + dx, y: s.y + dy })),
    fresh.filter((b) => b.parent === null).map((b) => b.id),
  );
}

export function pastePieces(at: Point = pageMiddle()) {
  if (held) place(held, at);
}

/** Words from anywhere become a text on the page. */
function pasteText(text: string, at: Point) {
  const words = text.trim().slice(0, 300);
  if (!words) return;
  const { style } = useDraw.getState();
  const shape: Shape = newShape(newId(), "text", at.x, at.y, {
    ...style,
    size: "m",
    text: words,
  });
  const lines = words.split("\n");
  const size = textSize(shape.size);
  const w = Math.max(
    ...lines.map((line) => measure(line, size, textWeight(shape))),
  );
  putIn(
    [],
    [{ ...shape, w: Math.ceil(w), h: Math.ceil(lines.length * size * 1.25) }],
    [],
  );
}

/** ⌘C, ⌘X and ⌘V, also to another drawing in another tab. */
export function startClipboard() {
  const stop = new AbortController();
  const { signal } = stop;
  let pointer: Point | null = null;
  const elsewhere = (e: Event) =>
    e.target instanceof Element &&
    e.target.closest("input, textarea, dialog, [popover]") !== null;

  const onCopy = (e: ClipboardEvent) => {
    if (elsewhere(e) || String(getSelection())) return;
    const pieces = pickedIds().length > 0 ? copyPicked() : null;
    if (!pieces || !e.clipboardData) return;
    e.preventDefault();
    e.clipboardData.setData(TYPE, JSON.stringify(pieces));
    e.clipboardData.setData(
      "text/plain",
      [
        ...pieces.blocks.map((b) => b.label),
        ...pieces.shapes.map((s) => s.text),
      ]
        .filter(Boolean)
        .join("\n"),
    );
    if (e.type === "cut" && !useDraw.getState().viewing) removeAll(pickedIds());
  };
  const onPaste = (e: ClipboardEvent) => {
    if (elsewhere(e) || !e.clipboardData || useDraw.getState().viewing) return;
    e.preventDefault();
    const at = pointer ? toPage(pointer.x, pointer.y) : pageMiddle();
    const raw = e.clipboardData.getData(TYPE);
    if (!raw) return pasteText(e.clipboardData.getData("text/plain"), at);
    try {
      held = zPieces.parse(JSON.parse(raw));
      place(held, at);
    } catch {
      notify("That couldn't be pasted here");
    }
  };
  document.addEventListener("copy", onCopy, { signal });
  document.addEventListener("cut", onCopy, { signal });
  document.addEventListener("paste", onPaste, { signal });
  window.addEventListener(
    "pointermove",
    (e) => {
      const over = (e.target as Element | null)?.closest?.(".draw-page");
      pointer =
        over && e.pointerType === "mouse"
          ? { x: e.clientX, y: e.clientY }
          : null;
    },
    { signal, passive: true },
  );
  return () => stop.abort();
}
