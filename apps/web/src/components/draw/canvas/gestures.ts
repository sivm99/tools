import { stopTyping } from "../store/add";
import { moveBy, removeAll } from "../store/arrange";
import { drawingNow, newId, pick, useDraw } from "../store/state";
import { panBy, type Point, toPage, zoomAt } from "./camera";
import { dragTo, letGo, NONE, useHand } from "./hand";
import {
  addPoints,
  erase,
  idAt,
  lift,
  pickArea,
  type Press,
  putDown,
  resize,
  settle,
} from "./press";
import { spotsOf } from "./spots";
import { tap } from "./tap";
import { drawnBy, PRESSED, shapeBetween } from "./tools";

const HOLD = 380;
const pointers = new Map<number, Point>();
let press: Press | null = null;
let spaceDown = false;
export const holdSpace = (down: boolean) => {
  spaceDown = down;
};
export const isPressing = () => press?.moved === true;

/** Lets go without doing anything. */
export function cancelPress() {
  clearTimeout(press?.hold);
  press = null;
  letGo();
}

function onDown(e: PointerEvent) {
  const el = e.target as Element;
  if (e.button > 1 || el.closest("[data-add], textarea")) return;
  if (e.pointerType === "pen") {
    // the palm landed first: the pen is what draws
    pointers.clear();
    cancelPress();
  } else if (
    pointers.size > 0 &&
    press?.mode === "draw" &&
    (press.pen || (press.moved && e.timeStamp - press.since > 250))
  )
    // a palm, or a finger that touches by accident, doesn't end a line that is being drawn
    return;
  stopTyping();
  if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
  const at = { x: e.clientX, y: e.clientY };
  (e.currentTarget as Element).setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, at);
  clearTimeout(press?.hold);
  const from = toPage(at.x, at.y);
  const p: Press = {
    ...at,
    moved: false,
    hit: idAt(el),
    mode: "pan",
    key: `hold-${newId()}`,
    from,
    done: { x: 0, y: 0 },
    ids: NONE,
    points: [from],
    since: e.timeStamp,
    pen: e.pointerType === "pen",
  };
  press = p;
  if (pointers.size > 1) {
    letGo();
    return Object.assign(p, { moved: true, mode: "pinch" });
  }
  const { viewing, moving, tool, selected } = useDraw.getState();
  if (viewing || moving || e.button === 1 || spaceDown) return;
  const grip = el.closest<HTMLElement>("[data-grip]")?.dataset.grip;
  if (grip && selected) {
    Object.assign(p, { mode: "size", grip, hit: selected });
    useHand.setState({ grabbed: new Set([selected]) });
  } else if (tool === "eraser") {
    p.mode = "erase";
    erase(at, at);
  } else if (drawnBy(tool)) p.mode = "draw";
  else if (tool === "select" && !p.hit && e.shiftKey) p.mode = "area";
  else if (tool === "select" && e.pointerType === "touch")
    // on touch a drag moves the page, so holding comes before lifting or picking many
    p.hold = setTimeout(() => {
      navigator.vibrate?.(12);
      if (p.hit) return lift(p);
      p.mode = "area";
      useHand.setState({ area: { a: from, b: from } });
    }, HOLD);
}

function moveCamera(e: PointerEvent, last: Point, at: Point) {
  const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
  if (!other) return panBy(at.x - last.x, at.y - last.y);
  const before = Math.hypot(last.x - other.x, last.y - other.y);
  const after = Math.hypot(at.x - other.x, at.y - other.y);
  if (before > 0)
    zoomAt(after / before, (at.x + other.x) / 2, (at.y + other.y) / 2);
  panBy((at.x - last.x) / 2, (at.y - last.y) / 2);
}

function onMove(e: PointerEvent) {
  const last = pointers.get(e.pointerId);
  const p = press;
  if (!last || !p) return;
  const at = { x: e.clientX, y: e.clientY };
  if (!p.moved) {
    const slack = p.mode === "draw" ? 3 : 6;
    if (Math.hypot(at.x - p.x, at.y - p.y) < slack) return;
    p.moved = true;
    clearTimeout(p.hold);
    const { tool, viewing, moving, selected } = useDraw.getState();
    const mine =
      e.pointerType !== "touch" || (p.hit !== null && p.hit === selected);
    const free =
      tool === "select" && !viewing && !moving && e.buttons !== 4 && !spaceDown;
    if (p.mode === "pan" && p.hit && mine && free) lift(p);
  }
  pointers.set(e.pointerId, at);
  const to = toPage(at.x, at.y);
  switch (p.mode) {
    case "lift":
      return dragTo(to);
    case "move": {
      const way = {
        x: Math.round(to.x - p.from.x),
        y: Math.round(to.y - p.from.y),
      };
      moveBy(p.key, p.ids, way.x - p.done.x, way.y - p.done.y);
      p.done = way;
      return;
    }
    case "size":
      return resize(p, to);
    case "draw": {
      addPoints(p, e);
      const shape = shapeBetween(p.from, to, p.points, e.shiftKey);
      if (shape)
        useHand.setState({ draft: { shape, from: p.from, since: p.since } });
      return;
    }
    case "erase":
      return erase(last, at);
    case "area":
      return useHand.setState({ area: { a: p.from, b: to } });
    default:
      moveCamera(e, last, at);
  }
}

function onUp(e: PointerEvent) {
  const p = press;
  if (!pointers.delete(e.pointerId) || !p) return;
  const to = toPage(e.clientX, e.clientY);
  const { drag, over, erased } = useHand.getState();
  clearTimeout(p.hold);
  letGo();
  if (pointers.size === 0) press = null;
  switch (p.mode) {
    case "lift": {
      const spot = drag && spotsOf(drawingNow().blocks).get(drag.id);
      if (spot && p.moved)
        settle(drag.id, over, spot.x + drag.dx, spot.y + drag.dy);
      else if (p.hit) pick([p.hit]);
      return;
    }
    case "move":
      // a single shape shows its panel afterwards; many stay picked
      if (!useDraw.getState().picked.includes(p.hit!)) pick([p.hit!]);
      return;
    case "draw": {
      const kind = drawnBy(useDraw.getState().tool);
      if (!kind || p.moved || kind === "pen" || kind === "marker")
        return putDown(p, to, e.shiftKey);
      const { x, y } = PRESSED[kind] ?? { x: 150, y: 150 };
      const from = { x: p.from.x - x / 2, y: p.from.y - y / 2 };
      return putDown({ ...p, from }, { x: from.x + x, y: from.y + y }, false);
    }
    case "erase":
      return removeAll([...erased]);
    case "area":
      return pickArea(p, to, e.shiftKey);
    case "pan":
      if (!p.moved) tap(p, e);
  }
}

function onCancel(e: PointerEvent) {
  const p = press;
  // a second finger, or a palm, that was never part of it
  if (!pointers.delete(e.pointerId)) return;
  cancelPress();
  // the system took the pointer away, not the hand: the line so far stays
  const tool = drawnBy(useDraw.getState().tool);
  if (
    p?.mode === "draw" &&
    p.moved &&
    p.points.length > 1 &&
    (tool === "pen" || tool === "marker")
  )
    putDown(p, p.points.at(-1)!, false);
}

function onWheel(e: WheelEvent) {
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 16 : 1;
  if (e.ctrlKey || e.metaKey)
    zoomAt(Math.exp(-e.deltaY * unit * 0.008), e.clientX, e.clientY);
  else if (e.shiftKey && e.deltaX === 0) panBy(-e.deltaY * unit, 0);
  else panBy(-e.deltaX * unit, -e.deltaY * unit);
}

/** Every pointer on the page is handled here; the things on it only say who they are. */
export function startGestures(page: HTMLElement) {
  const stop = new AbortController();
  const { signal } = stop;
  page.addEventListener("pointerdown", onDown, { signal });
  page.addEventListener("pointermove", onMove, { signal });
  page.addEventListener("pointerup", onUp, { signal });
  page.addEventListener("pointercancel", onCancel, { signal });
  page.addEventListener(
    "lostpointercapture",
    (e) => pointers.delete(e.pointerId),
    { signal },
  );
  page.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
  // after a tap the browser would move the focus away from words just begun
  page.addEventListener(
    "mousedown",
    (e) => {
      if (!(e.target as Element).closest("textarea, [data-add]"))
        e.preventDefault();
    },
    { signal },
  );
  page.addEventListener("wheel", onWheel, { passive: false, signal });
  // Safari zooms the whole site on a trackpad pinch
  for (const name of ["gesturestart", "gesturechange"])
    page.addEventListener(name, (e) => e.preventDefault(), { signal });
  return () => {
    stop.abort();
    pointers.clear();
    cancelPress();
  };
}
