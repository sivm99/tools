import type { PointerEvent as ReactPointerEvent } from "react";

/** Follows one pointer from press to release and says how far it has moved. */
export function follow(
  e: ReactPointerEvent<HTMLElement>,
  onMove: (dx: number, dy: number) => void,
) {
  if (e.button !== 0 || !e.isPrimary) return;
  e.preventDefault();
  const target: HTMLElement = e.currentTarget;
  const { clientX, clientY, pointerId } = e;
  const stop = new AbortController();
  const { signal } = stop;
  target.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  target.setPointerCapture(pointerId);
  target.addEventListener(
    "pointermove",
    (move) => onMove(move.clientX - clientX, move.clientY - clientY),
    { signal },
  );
  for (const end of ["pointerup", "pointercancel"] as const)
    target.addEventListener(end, () => stop.abort(), { signal });
}

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Which way an arrow key points, ten times as far with Shift. */
export function nudge(e: React.KeyboardEvent) {
  const way = ARROWS[e.key];
  if (!way) return null;
  e.preventDefault();
  const far = e.shiftKey ? 10 : 1;
  return [way[0] * far, way[1] * far] as const;
}
