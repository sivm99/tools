import { BLOCK, type TreeLook } from "$/lib/draw";

/** A block as it is drawn right now: `x` is its middle, `y` its top, `size` 1 when it is fully grown. */
export type Body = { x: number; y: number; h: number; size: number };

/** Lines that go down, turned on their side for a tree that grows across. */
function run(
  [x1, y1]: [number, number],
  [x2, y2]: [number, number],
  lines: TreeLook["lines"],
  sideways: boolean,
) {
  const at = (along: number, over: number) =>
    sideways ? `${along} ${over}` : `${over} ${along}`;
  const [a1, o1] = sideways ? [x1, y1] : [y1, x1];
  const [a2, o2] = sideways ? [x2, y2] : [y2, x2];
  if (lines === "straight") return `M${at(a1, o1)}L${at(a2, o2)}`;
  const middle = (a1 + a2) / 2;
  if (lines === "elbow") {
    const r = Math.min(12, Math.abs(o2 - o1) / 2, Math.abs(a2 - a1) / 2);
    if (r < 1) return `M${at(a1, o1)}L${at(a2, o2)}`;
    const on = Math.sign(a2 - a1) * r;
    const over = Math.sign(o2 - o1) * r;
    return `M${at(a1, o1)}L${at(middle - on, o1)}Q${at(middle, o1)} ${at(middle, o1 + over)}L${at(middle, o2 - over)}Q${at(middle, o2)} ${at(middle + on, o2)}L${at(a2, o2)}`;
  }
  if (sideways)
    return `M${at(a1, o1)}C${at(middle, o1)} ${at(middle, o2)} ${at(a2, o2)}`;
  const down = a2 - a1;
  const slack = Math.min(60, Math.abs(o2 - o1) * 0.3);
  const bend =
    down >= 0
      ? Math.max(down * 0.55, slack)
      : slack + Math.min(100, -down * 0.6);
  return `M${at(a1, o1)}C${at(a1 + bend, o1)} ${at(a2 - bend, o2)} ${at(a2, o2)}`;
}

/** From one block to one under it. It leaves from the side when the other stands beside it. */
export function connector(up: Body, to: Body, { lines, flow }: TreeLook) {
  const bottom = up.y + up.h * up.size;
  const away = to.x - up.x;
  const beside = Math.abs(away) > (BLOCK.width / 2) * (up.size + to.size);
  if (beside && (flow === "across" || to.y < bottom + 12)) {
    const way = Math.sign(away) * (BLOCK.width / 2);
    return run(
      [up.x + way * up.size, up.y + (up.h * up.size) / 2],
      [to.x - way * to.size, to.y + (to.h * to.size) / 2],
      lines,
      true,
    );
  }
  return run([up.x, bottom], [to.x, to.y], lines, false);
}
