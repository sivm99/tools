import { expect, test } from "bun:test";

import { newShape } from "$/lib/draw";

import { connector } from "./connector";
import { linePath, shapePath } from "./outline";

const up = { x: 0, y: 0, h: 68, size: 1 };
const ends = (d: string) => {
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return [n.slice(0, 2), n.slice(-2)];
};

test("a line joins the bottom of one block to the top of the next", () => {
  for (const lines of ["curved", "elbow", "straight"] as const)
    expect(
      ends(
        connector(
          up,
          { x: 300, y: 156, h: 68, size: 1 },
          { lines, flow: "down" },
        ),
      ),
    ).toEqual([
      [0, 68],
      [300, 156],
    ]);
});

test("a block standing beside the other is joined side to side", () => {
  const beside = { x: -300, y: 0, h: 68, size: 1 };
  expect(ends(connector(up, beside, { lines: "elbow", flow: "down" }))).toEqual(
    [
      [-100, 34],
      [-200, 34],
    ],
  );
  const lower = { x: 272, y: 200, h: 68, size: 1 };
  expect(
    ends(connector(up, lower, { lines: "curved", flow: "across" })),
  ).toEqual([
    [100, 34],
    [172, 234],
  ]);
});

test("every kind of shape has an outline, and a single dot can be seen", () => {
  const size = { w: 100, h: 60 };
  for (const kind of ["box", "oval", "diamond", "star", "arrow"] as const)
    expect(shapePath(newShape("a", kind, 0, 0, size))).toStartWith("M");
  expect(linePath([5, 5])).toBe("M5 5h0.01");
});
