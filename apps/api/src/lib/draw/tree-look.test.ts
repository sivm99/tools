import { expect, test } from "bun:test";

import {
  type Block,
  layoutDrawing,
  newBlock,
  newTree,
  unlinkBlock,
  zBlock,
} from ".";

let n = 0;
const newId = () => `b${++n}`;
const across = (): [Block, Block, Block] => {
  const [top, left, right] = newTree(newId) as [Block, Block, Block];
  return [{ ...top, lines: "elbow", flow: "across" }, left, right];
};

test("a block from before trees had a look gets the usual one", () => {
  const { lines: _, flow: __, ...old } = newBlock("a", "block");
  expect(zBlock.parse(old)).toMatchObject({ lines: "curved", flow: "down" });
});

test("a tree that grows across keeps its sides level with the top block", () => {
  const [top, left, right] = across();
  const second = newBlock(newId(), "block", right.id);
  const spots = layoutDrawing([top, left, right, second]);
  const at = (b: Block) => spots.get(b.id)!;
  expect(at(left).x).toBeLessThan(at(top).x - 200);
  expect(at(right).x).toBeGreaterThan(at(top).x + 200);
  expect(at(second).x).toBeGreaterThan(at(right).x + 200);
  expect(new Set([top, left, right, second].map((b) => at(b).y)).size).toBe(1);
});

test("branches on one side of an across tree never lie over each other", () => {
  const [top, left, right] = across();
  const more = [1, 2, 3].map(() => newBlock(newId(), "block", right.id));
  const other = newBlock(newId(), "block", top.id, "right");
  const spots = layoutDrawing([top, left, right, other, ...more]);
  const last = Math.max(...more.map((b) => spots.get(b.id)!.y));
  expect(spots.get(other.id)!.y).toBeGreaterThan(last);
});

test("a branch that is cut off stays where it was and keeps the look of its tree", () => {
  const [top, left, right] = across();
  const before = layoutDrawing([top, left, right]).get(right.id);
  const after = unlinkBlock([top, left, right], right.id);
  expect(layoutDrawing(after).get(right.id)).toEqual(before!);
  expect(after.find((b) => b.id === right.id)).toMatchObject({
    parent: null,
    lines: "elbow",
    flow: "across",
  });
});
