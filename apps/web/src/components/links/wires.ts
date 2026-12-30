/** Below this the cards are one column, and the wires run down its side. */
const NARROW = 560;

const n = Math.round;

function draw(board: HTMLElement) {
  const box = board.getBoundingClientRect();
  const zoom = box.width / board.offsetWidth || 1;
  const place = (element: Element) => {
    const r = element.getClientRects()[0] ?? element.getBoundingClientRect();
    return {
      left: (r.left - box.left) / zoom,
      top: (r.top - box.top) / zoom,
      width: r.width / zoom,
      height: r.height / zoom,
    };
  };
  const line = board.querySelector("[data-line]");
  if (!line) return;
  const address = place(line);
  const from = address.top + address.height;
  const firstRow = Math.min(
    ...[...board.querySelectorAll("[data-card]")].map(
      (card) => place(card).top,
    ),
  );
  for (const wire of board.querySelectorAll<SVGPathElement>("[data-wire]")) {
    const id = CSS.escape(wire.dataset.wire!);
    const piece = board.querySelector(`[data-piece="${id}"]`);
    const card = board.querySelector(`[data-card="${id}"]`);
    if (!piece || !card) continue;
    const to = place(card);
    if (board.offsetWidth < NARROW) {
      const y = n(to.top + to.height / 2);
      wire.setAttribute(
        "d",
        `M14 ${n(from)}V${y - 12}q0 12 12 12H${n(to.left)}`,
      );
      continue;
    }
    const start = place(piece);
    const x = n(start.left + start.width / 2);
    const bend = (firstRow - from) * 0.6;
    if (to.top > firstRow + 1) {
      // Lower rows are reached through the gap between the columns.
      const gap = n(to.left - 8);
      const y = n(to.top + to.height / 2);
      wire.setAttribute(
        "d",
        `M${x} ${n(from)}C${x} ${n(from + bend)} ${gap} ${n(firstRow - bend)} ${gap} ${n(firstRow)}V${y - 8}q0 8 8 8`,
      );
      continue;
    }
    const end = n(to.left + to.width / 2);
    wire.setAttribute(
      "d",
      `M${x} ${n(from)}C${x} ${n(from + bend)} ${end} ${n(to.top - bend)} ${end} ${n(to.top)}`,
    );
  }
}

/** Keeps every wire between a piece of the address and its card, whatever the screen's width. */
export function wireUp(board: HTMLElement | null) {
  if (!board) return;
  const watcher = new ResizeObserver(() => draw(board));
  watcher.observe(board);
  draw(board);
  return () => watcher.disconnect();
}
