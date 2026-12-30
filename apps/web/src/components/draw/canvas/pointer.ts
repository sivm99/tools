import type { PointerEvent as ReactPointerEvent } from "react";

/** Follows one pointer until it lifts. Escape or a lost pointer ends it without a drop. Returns how to let go of it. */
export function track(
  pointerId: number,
  move: (x: number, y: number) => void,
  end: (dropped: boolean) => void,
) {
  const release = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
  };
  const stop = (dropped: boolean) => {
    release();
    end(dropped);
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerId === pointerId) move(e.clientX, e.clientY);
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId === pointerId) stop(true);
  };
  const onCancel = (e: PointerEvent) => {
    if (e.pointerId === pointerId) stop(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") stop(false);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey);
  return release;
}

/** For `onPointerDown`: tells a drag from a press, so the same button can still be clicked */
export function onDragStart(
  start: (pointerId: number, x: number, y: number) => void,
) {
  return (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    const { pointerId, clientX, clientY } = e;
    const target = e.currentTarget;
    if (target.hasPointerCapture(pointerId))
      target.releasePointerCapture(pointerId);
    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    const onMove = (m: PointerEvent) => {
      if (m.pointerId !== pointerId) return;
      if (Math.hypot(m.clientX - clientX, m.clientY - clientY) < 6) return;
      stop();
      // the click that follows a drag must not count as a press
      window.addEventListener("click", swallow, { capture: true, once: true });
      window.addEventListener(
        "pointerup",
        () =>
          setTimeout(
            () => window.removeEventListener("click", swallow, true),
            0,
          ),
        { once: true },
      );
      start(pointerId, m.clientX, m.clientY);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };
}
const swallow = (e: Event) => {
  e.stopPropagation();
  e.preventDefault();
};
