import { canHold } from "$/lib/draw";

import { showOverlay } from "@/stores/search-store";

import { add, addBeside } from "../store/add";
import { copyAll, nudge, removeAll } from "../store/arrange";
import { redo, undo } from "../store/edit";
import { drawingNow, pick, pickedIds, setTool, useDraw } from "../store/state";
import type { Point } from "./camera";
import { fit, zoomBy } from "./camera";
import { canType } from "./can-type";
import { cancelPress, holdSpace } from "./gestures";
import { toolFor } from "./tools";

const ARROWS: Record<string, Point | undefined> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** With ⌘ or Ctrl. True when the key was used. */
function command(key: string, shift: boolean) {
  const { viewing } = useDraw.getState();
  const ids = pickedIds();
  if (key === "z" || key === "y") {
    if (key === "y" || shift) redo();
    else undo();
    return true;
  }
  if (viewing) return false;
  if (key === "a") {
    const { blocks, shapes } = drawingNow();
    pick([...blocks, ...shapes].map((x) => x.id));
    return true;
  }
  if (key !== "d" || ids.length === 0) return false;
  copyAll(ids);
  return true;
}

function escape() {
  if (useDraw.getState().moving) useDraw.setState({ moving: null });
  else setTool("select");
  cancelPress();
}

/** Building a tree without leaving the keyboard. */
function grow(e: KeyboardEvent, id: string | null) {
  const { blocks, shapes } = drawingNow();
  const block = blocks.find((b) => b.id === id);
  if (e.key === "Enter") {
    const shape = shapes.find((s) => s.id === id);
    if (block && e.shiftKey) addBeside(block.id);
    else if (block || (shape && canType(shape)))
      useDraw.setState({ editing: id });
    else return false;
    return true;
  }
  if (!block || !canHold(block) || e.shiftKey) return false;
  add(block.kind, block.id);
  return true;
}

function press(e: KeyboardEvent) {
  const key = e.key.toLowerCase();
  if (e.metaKey || e.ctrlKey) return command(key, e.shiftKey);
  if (e.altKey) return false;
  if (key === "+" || key === "=") zoomBy(1.25);
  else if (key === "-") zoomBy(0.8);
  else if (key === "0") fit();
  else if (key === "escape") escape();
  else if (key === "?") showOverlay("shortcuts");
  else if (useDraw.getState().viewing) return false;
  else if (key === "enter" || key === "tab")
    return grow(e, useDraw.getState().selected);
  else if (key === " ") holdSpace(true);
  else if (key === "delete" || key === "backspace") removeAll(pickedIds());
  else {
    const arrow = ARROWS[e.key];
    const tool = toolFor(key);
    const by = e.shiftKey ? 50 : 10;
    if (arrow && pickedIds().length > 0) nudge(arrow.x * by, arrow.y * by);
    else if (tool && !e.shiftKey) setTool(tool);
    else return false;
  }
  return true;
}

export function startKeys(page: HTMLElement) {
  const stop = new AbortController();
  const { signal } = stop;
  window.addEventListener(
    "keydown",
    (e) => {
      const el = e.target instanceof Element ? e.target : null;
      if (
        e.defaultPrevented ||
        el?.closest("input, select, textarea") ||
        // Escape closes an open box, and nothing behind it
        document.querySelector("dialog[open], :popover-open")
      )
        return;
      // a button somewhere else on the page keeps its own Enter, Space and Tab
      const own = [" ", "Enter", "Tab"].includes(e.key);
      if (own && el !== document.body && !page.contains(el)) return;
      if (press(e)) e.preventDefault();
    },
    { signal },
  );
  const release = (e: Event) => {
    if (!(e instanceof KeyboardEvent) || e.key === " ") holdSpace(false);
  };
  window.addEventListener("keyup", release, { signal });
  window.addEventListener("blur", release, { signal });
  return () => stop.abort();
}
