import type { Box } from "./layout";

const WAYS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
} as const;
export type Way = keyof typeof WAYS;
export const isWay = (key: string): key is Way => Object.hasOwn(WAYS, key);

/** Space between two stretches of a line, 0 when they overlap. */
const apart = (a: number, aSize: number, b: number, bSize: number) =>
  Math.max(0, b - (a + aSize), a - (b + bSize));

/** The place in `boxes` of the one that comes next in that direction, or -1. Straight ahead beats nearer but off to the side. */
export function nearest(from: Box, boxes: readonly Box[], way: Way) {
  const [dx, dy] = WAYS[way];
  let best = { at: -1, far: Number.POSITIVE_INFINITY };
  boxes.forEach((box, at) => {
    const ahead =
      dx * (box.x + box.width / 2 - from.x - from.width / 2) +
      dy * (box.y + box.height / 2 - from.y - from.height / 2);
    // Something that still overlaps along the way isn't further along.
    const reach = dx
      ? (from.width + box.width) / 2
      : (from.height + box.height) / 2;
    if (ahead < reach * 0.9) return;
    const aside = dx
      ? apart(from.y, from.height, box.y, box.height)
      : apart(from.x, from.width, box.x, box.width);
    const centre = dx
      ? Math.abs(box.y + box.height / 2 - from.y - from.height / 2)
      : Math.abs(box.x + box.width / 2 - from.x - from.width / 2);
    const far = ahead - reach + aside * 1.3 + centre * 0.2;
    if (far < best.far) best = { at, far };
  });
  return best.at;
}
