import { expect, test } from "bun:test";

import { type Turn, turned } from "./turn";

/** Where the picture's top-left corner ends up: turned clockwise, then mirrored. */
function corner({ rotate, flip, flop }: Turn) {
  let [x, y] = [-1, -1];
  for (let i = 0; i < rotate / 90; i++) [x, y] = [-y, x];
  return [flop ? -x : x, flip ? -y : y];
}

test("a turn to the right always looks like one, mirrored or not", () => {
  for (const flip of [false, true])
    for (const flop of [false, true])
      for (const rotate of [0, 90, 180, 270] as const) {
        const before = { rotate, flip, flop };
        const [x, y] = corner(before);
        const right = { ...before, rotate: turned(before, "right") };
        const left = { ...before, rotate: turned(before, "left") };
        expect(corner(right)).toEqual([-y!, x!]);
        expect(corner(left)).toEqual([y!, -x!]);
      }
});
