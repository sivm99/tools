import { expect, test } from "bun:test";

import {
  apply,
  type Block,
  diff,
  type Drawing,
  emptyDrawing,
  merge,
  newBlock,
  newShape,
  repairDrawing,
} from "./index";

const page = (...blocks: Block[]): Drawing => ({ ...emptyDrawing(), blocks });
const under = (id: string, parent: string | null) =>
  newBlock(id, "block", parent);
const start = page(under("top", null), under("l", "top"), under("r", "top"));

test("a diff turns one drawing into the other, and is empty for a copy", () => {
  const other = {
    ...page(under("r", null), under("x", "r")),
    title: "B",
    shapes: [newShape("s", "star", 1, 2)],
  };
  expect(apply(start, diff(start, other))).toEqual(other);
  expect(apply(other, diff(other, start))).toEqual(start);
  expect(diff(start, structuredClone(start))).toEqual([]);
});

test("added, removed and reordered items come out right", () => {
  const [top, l, r] = start.blocks as [Block, Block, Block];
  const from = page(top, l, r, under("a", "l"), under("b", "l"));
  const to = page(top, under("c", "r"), r, l, under("b", "l"));
  expect(apply(from, diff(from, to))).toEqual(to);
  expect(apply(to, diff(to, from))).toEqual(from);
});

test("sending an edit a second time changes nothing", () => {
  const ops = diff(start, page(...start.blocks.slice(0, 2), under("n", "l")));
  const once = apply(start, ops);
  expect(apply(once, ops)).toEqual(once);
});

test("two people changing different things keep both, whoever is first", () => {
  const mine = diff(start, { ...start, title: "Ours" });
  const yours = diff(start, page(...start.blocks, under("n", "l")));
  const one = merge(apply(start, mine), yours, repairDrawing)!;
  expect(one).toEqual(merge(apply(start, yours), mine, repairDrawing)!);
  expect([one.title, one.blocks.length]).toEqual(["Ours", 4]);
});

test("changing something that was removed does nothing", () => {
  const gone = page(...start.blocks.slice(0, 2));
  const edit = diff(
    start,
    page(...start.blocks.map((b) => ({ ...b, label: "x" }))),
  );
  expect(merge(gone, edit, repairDrawing)!.blocks.map((b) => b.id)).toEqual([
    "top",
    "l",
  ]);
});
