import { clamp } from "../minis/maths";

export type Box = { left: number; top: number; right: number; bottom: number };

/** Boxes relative to the board, so dragging the board changes nothing. */
export function boxIn(board: Element) {
  const origin = board.getBoundingClientRect();
  return (element: Element): Box => {
    const box = element.getBoundingClientRect();
    return {
      left: box.left - origin.left,
      top: box.top - origin.top,
      right: box.right - origin.left,
      bottom: box.bottom - origin.top,
    };
  };
}

const drop = (x: number, y: number, toX: number, toY: number) => {
  const bend = (toY - y) * 0.55;
  return `C${x} ${y + bend} ${toX} ${toY - bend} ${toX} ${toY}`;
};

/** From the search box to a frame: across, straight down, or along the gutter to frames further away. */
export function mainWire(hub: Box, frame: Box, order: number) {
  if (frame.top < hub.bottom && frame.left > hub.right) {
    const y = clamp(
      (hub.top + hub.bottom) / 2,
      frame.top + 20,
      frame.bottom - 20,
    );
    const start = (hub.top + hub.bottom) / 2;
    const bend = (frame.left - hub.right) * 0.5;
    return `M${hub.right} ${start}C${hub.right + bend} ${start} ${frame.left - bend} ${y} ${frame.left} ${y}`;
  }
  const from = clamp(
    hub.left + 40 + order * ((hub.right - hub.left - 80) / 3),
    hub.left + 20,
    hub.right - 20,
  );
  if (frame.top - hub.bottom < 340) {
    const x = frame.left + (frame.right - frame.left) * 0.72;
    return `M${from} ${hub.bottom}${drop(from, hub.bottom, x, frame.top)}`;
  }
  const x = frame.left - 12;
  const start = clamp(x, hub.left + 24, hub.right - 24);
  const y = frame.top + (frame.bottom - frame.top) * 0.4;
  return `M${start} ${hub.bottom}${drop(start, hub.bottom, x, hub.bottom + 48)}V${y - 12}q0 12 12 12`;
}

export type Branch = { path: string; d: string };

/** From a frame to each of its tools: one trunk per column, with an elbow into every row. */
export function branches(frame: Box, tools: { path: string; box: Box }[]) {
  const tops = new Map<number, number>();
  for (const { box } of tools) {
    const x = Math.round(box.left);
    tops.set(x, Math.min(tops.get(x) ?? Number.POSITIVE_INFINITY, box.top));
  }
  return tools.map(({ path, box }): Branch => {
    const x = Math.round(box.left) + 7;
    const y = (box.top + box.bottom) / 2;
    const beside = box.left > frame.right;
    if (beside) {
      const start = (frame.top + frame.bottom) / 2;
      const middle = (frame.right + box.left) / 2;
      return {
        path,
        d: `M${frame.right} ${start}C${middle + 6} ${start} ${middle - 6} ${y} ${x + 9} ${y}`,
      };
    }
    const from = clamp(x, frame.left + 7, frame.right - 7);
    const top = tops.get(Math.round(box.left))!;
    if (frame.left - x > 60) {
      // The further the column, the higher its wire leaves, so none of them cross.
      const start = frame.bottom - 22 - (frame.left - x) * 0.06;
      const lead = `C${x + (frame.left - x) * 0.35} ${start} ${x} ${start + 12} ${x} ${top}`;
      return { path, d: `M${frame.left} ${start}${lead}V${y - 7}q0 7 7 7h3` };
    }
    const lead = from === x ? "" : drop(from, frame.bottom, x, top);
    return {
      path,
      d: `M${from} ${frame.bottom}${lead}V${y - 7}q0 7 7 7h3`,
    };
  });
}
