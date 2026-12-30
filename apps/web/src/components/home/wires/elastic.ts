import { panBy, resetView, viewStore } from "@/stores/view-store";

/** With a mouse the empty sheet can be pulled like rubber: board and dots follow, then spring back. */
export function elastic(board: HTMLElement | null) {
  if (!board) return;
  const area = board.closest("main") ?? board;
  const stop = new AbortController();
  const { signal } = stop;
  let last: PointerEvent | null = null;
  let frame = 0;

  const settle = (speed = { x: 0, y: 0 }) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return resetView();
    const { x, y } = viewStore.getState();
    const next = {
      x: (speed.x - x * 0.09) * 0.8,
      y: (speed.y - y * 0.09) * 0.8,
    };
    if (Math.hypot(x, y) + Math.hypot(next.x, next.y) < 0.4) return resetView();
    panBy(next.x, next.y);
    frame = requestAnimationFrame(() => settle(next));
  };
  area.addEventListener(
    "pointerdown",
    (e) => {
      const taken = (e.target as Element).closest(
        "a, button, input, label, p, h1, h2, dl, [data-hub]",
      );
      if (taken || e.pointerType !== "mouse" || e.button) return;
      e.preventDefault();
      cancelAnimationFrame(frame);
      last = e;
      area.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  area.addEventListener(
    "pointermove",
    (e) => {
      if (!last) return;
      const { x, y } = viewStore.getState();
      const give = 1 / (1 + Math.hypot(x, y) / 160);
      panBy(
        (e.clientX - last.clientX) * give,
        (e.clientY - last.clientY) * give,
      );
      last = e;
    },
    { signal },
  );
  for (const end of ["pointerup", "pointercancel"] as const)
    area.addEventListener(
      end,
      () => {
        if (!last) return;
        last = null;
        settle();
      },
      { signal },
    );
  const unsubscribe = viewStore.subscribe(({ x, y }) => {
    board.style.translate = x || y ? `${x}px ${y}px` : "";
  });
  return () => {
    stop.abort();
    unsubscribe();
    cancelAnimationFrame(frame);
  };
}
