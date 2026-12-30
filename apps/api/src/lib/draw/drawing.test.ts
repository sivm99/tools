import { expect, test } from "bun:test";

import {
  apply,
  BLOCK,
  type Block,
  blockLines,
  blockTitle,
  branchOf,
  canHold,
  copyBlock,
  diff,
  type Drawing,
  DRAWING_LIMITS,
  emptyDrawing,
  freePlace,
  freeSide,
  heldBy,
  idsWithin,
  layoutDrawing,
  linkBlock,
  makeRoom,
  merge,
  newBlock,
  newShape,
  newTree,
  penShape,
  placeBlock,
  removeBlock,
  repairDrawing,
  shift,
  structures,
  topmost,
  unlinkBlock,
  zDrawing,
} from "./index";

const tree = (): Block[] => [
  newBlock("top", "block"),
  newBlock("l", "block", "top", "left"),
  newBlock("r", "person", "top", "right"),
  newBlock("ll", "block", "l", "left"),
  newBlock("lr", "note", "l", "right"),
  newBlock("rl", "block", "r", "left"),
  newBlock("rb", "block", "r", "below"),
];
const valid = (blocks: Block[]) =>
  zDrawing.safeParse({ version: 2, title: "", blocks, shapes: [] }).success;

test("blocks never overlap, and left is always left", () => {
  const blocks = tree();
  const at = layoutDrawing(blocks);
  for (const a of blocks) {
    const p = at.get(a.id)!;
    for (const b of blocks) {
      const q = at.get(b.id)!;
      if (a !== b && p.y === q.y)
        expect(Math.abs(p.x - q.x)).toBeGreaterThanOrEqual(BLOCK.width);
    }
    if (a.parent === null) continue;
    const up = at.get(a.parent)!;
    expect(p.y).toBeGreaterThan(up.y);
    if (a.side === "left") expect(p.x).toBeLessThan(up.x);
    if (a.side === "right") expect(p.x).toBeGreaterThan(up.x);
  }
});

test("a dragged block lands where it is dropped and takes its branch along", () => {
  const before = layoutDrawing(tree());
  const free = placeBlock(tree(), "l", -700, 300);
  const after = layoutDrawing(free);
  expect(after.get("l")).toMatchObject({ x: -700, y: 300 });
  expect(after.get("ll")!.x - after.get("l")!.x).toBe(
    before.get("ll")!.x - before.get("l")!.x,
  );
  const crossed = placeBlock(tree(), "l", 900, 200);
  expect(crossed.find((b) => b.id === "l")!.side).toBe("right");
  expect(layoutDrawing(crossed).get("l")).toMatchObject({ x: 900, y: 200 });
});

test("links, unlinks, copies and removes whole branches", () => {
  expect(linkBlock(tree(), "l", "ll", "left")).toEqual(tree());
  const linked = linkBlock(tree(), "l", "rb", "right");
  expect([...branchOf(linked, "r")].toSorted()).toEqual([
    "l",
    "ll",
    "lr",
    "r",
    "rb",
    "rl",
  ]);

  const loose = unlinkBlock(tree(), "l");
  expect(loose.find((b) => b.id === "l")!.parent).toBeNull();
  const { x, y } = layoutDrawing(tree()).get("l")!;
  expect(layoutDrawing(loose).get("l")).toMatchObject({ x, y });

  let n = 0;
  const copied = copyBlock(tree(), "l", () => `copy${n++}`);
  expect(copied.length).toBe(tree().length + 3);
  expect(removeBlock(tree(), "l").map((b) => b.id)).toEqual([
    "top",
    "r",
    "rl",
    "rb",
  ]);
  for (const blocks of [tree(), linked, loose, copied])
    expect(valid(blocks)).toBe(true);
});

test("refuses loops, missing parents and repeated ids", () => {
  expect(
    valid([newBlock("a", "block", "b"), newBlock("b", "block", "a")]),
  ).toBe(false);
  expect(valid([newBlock("a", "block", "a")])).toBe(false);
  expect(valid([newBlock("a", "block", "gone")])).toBe(false);
  expect(valid([newBlock("a", "block"), newBlock("a", "block")])).toBe(false);
});

test("names blocks, and new ones go to the emptier side", () => {
  expect(blockTitle(newBlock("a", "block"))).toBe("Block");
  expect(blockTitle(newBlock("a", "person"))).toBe("Person");
  expect(blockTitle({ ...newBlock("a", "note"), label: "Later" })).toBe(
    "Later",
  );
  const person = {
    ...newBlock("a", "person"),
    label: "Ravi",
    role: "Lead",
    email: "ravi@example.com",
  };
  // the role stands beside the name
  expect(blockLines(person)).toEqual([
    { field: "email", text: "ravi@example.com", rows: 1 },
  ]);
  expect(canHold(person)).toBe(true);
  expect(canHold(newBlock("a", "note"))).toBe(false);
  expect(freeSide([newBlock("a", "block")], "a")).toBe("left");
  expect(freeSide(tree(), "top")).toBe("left");
  expect(freeSide(tree().slice(0, 2), "top")).toBe("right");
});

test("a new drawing is empty, and a new tree stands where it is put", () => {
  expect(zDrawing.parse(emptyDrawing())).toEqual({
    version: 2,
    title: "",
    blocks: [],
    shapes: [],
  });
  let n = 0;
  const blocks = newTree(() => `n${n++}`, 40, 60);
  expect(valid(blocks)).toBe(true);
  expect(layoutDrawing(blocks).get("n0")).toMatchObject({ x: 40, y: 60 });
  expect(blocks.map((b) => b.side)).toEqual(["below", "left", "right"]);
});

// ── several structures ──
const page = (blocks: Block[], shapes: Drawing["shapes"] = []): Drawing => ({
  version: 2,
  title: "",
  blocks,
  shapes,
});
const at = (id: string, dx: number, dy = 0) => ({
  ...newBlock(id, "block"),
  dx,
  dy,
});
const heading = (id: string, x: number, y = -80) =>
  newShape(id, "text", x, y, { w: 100, h: 40, text: id });
const spot = (d: Drawing, id: string) => {
  const { x, y } = layoutDrawing(d.blocks).get(id)!;
  return { x, y };
};

test("structures stand on their own, and a new one goes beside them", () => {
  const one = page([at("a", 0), at("b", 900)]);
  const more = page([...one.blocks, newBlock("k", "block", "a", "right")]);
  expect(spot(more, "b")).toEqual(spot(one, "b"));
  const free = freePlace(more);
  expect(free.y).toBe(0);
  expect(free.x - BLOCK.width / 2).toBeGreaterThan(
    structures(more.blocks).get("b")!.x1,
  );
  expect(freePlace(page([]))).toEqual({ x: 0, y: 0 });
});

test("a structure that grows pushes the next one aside, with its heading", () => {
  const before = page([at("a", 0), at("b", 260)], [heading("h", 210)]);
  const grown = page(
    [...before.blocks, newBlock("k", "block", "a", "right")],
    before.shapes,
  );
  const after = makeRoom(before, grown);
  const areas = structures(after.blocks);
  expect(areas.get("b")!.x0).toBeGreaterThan(areas.get("a")!.x1);
  const moved = spot(after, "b").x - 260;
  expect(after.shapes[0]!.x).toBe(210 + moved);
  expect(spot(after, "a")).toEqual({ x: 0, y: 0 });

  // these already lay over each other
  const over = page([at("a", 0), at("b", 50)]);
  const more = page([...over.blocks, newBlock("k", "block", "a", "right")]);
  expect(makeRoom(over, more)).toBe(more);
});

test("a structure in a box is pushed with the box, and pushes the one after it", () => {
  const box = newShape("box", "box", 150, -100, { w: 230, h: 300 });
  const before = page(
    [at("a", 0), at("b", 260), at("c", 560)],
    [box, heading("h", 200)],
  );
  const grown = page(
    [...before.blocks, newBlock("k", "block", "a", "right")],
    before.shapes,
  );
  const after = makeRoom(before, grown);
  const moved = spot(after, "b").x - 260;
  expect(moved).toBeGreaterThan(0);
  expect(after.shapes.map((s) => s.x)).toEqual([150 + moved, 200 + moved]);
  const areas = structures(after.blocks);
  expect(areas.get("c")!.x0).toBeGreaterThan(areas.get("b")!.x1);
});

test("a box moves with what is in it, and an area picks what it covers", () => {
  const box = newShape("box", "box", -150, -100, { w: 300, h: 300 });
  const d = page(
    [at("a", 0), at("far", 900)],
    [box, heading("in", -50), heading("out", 700)],
  );
  expect([...heldBy(d, "box")].toSorted()).toEqual(["a", "box", "in"]);
  expect([...heldBy(d, "in")]).toEqual(["in"]);
  const moved = shift(d, heldBy(d, "box"), 10, 20);
  expect(spot(moved, "a")).toEqual({ x: 10, y: 20 });
  expect(spot(moved, "far")).toEqual(spot(d, "far"));
  expect(moved.shapes.map((s) => s.x)).toEqual([-140, -40, 700]);
  expect(shift(d, new Set(["a"]), 0, 0)).toBe(d);
  expect(idsWithin(d, { x0: -200, y0: -200, x1: 200, y1: 250 })).toEqual([
    "a",
    "box",
    "in",
  ]);
  expect([...topmost(tree(), new Set(["l", "ll", "rb"]))]).toEqual(["l", "rb"]);
});

test("a long pen line is thinned out until it fits, ends included", () => {
  const points = Array.from({ length: 5000 }, (_, i) => ({
    x: i - 100,
    y: (i % 50) + 0.4,
  }));
  const line = penShape("p", "pen", points);
  expect(line.path.length).toBeLessThanOrEqual(DRAWING_LIMITS.path);
  expect(line).toMatchObject({ x: -100, y: 0, w: 4999, h: 49 });
  expect(line.path.startsWith("0 0 ")).toBe(true);
  expect(line.path.endsWith("4999 49")).toBe(true);
  expect(zDrawing.safeParse(page([], [line])).success).toBe(true);
});

test("two people drawing at once keep both, and clashes are settled", () => {
  const start = page(tree(), [heading("h", 0)]);
  const [first] = start.shapes;
  const mine = diff(start, {
    ...start,
    shapes: [{ ...first!, color: "blue" }],
  });
  const yours = diff(
    start,
    page(
      [...tree(), newBlock("n", "block", "ll", "left")],
      [first!, heading("h2", 300)],
    ),
  );
  const one = merge(apply(start, mine), yours, repairDrawing)!;
  expect(one).toEqual(merge(apply(start, yours), mine, repairDrawing)!);
  expect([one.shapes[0]!.color, one.shapes.length, one.blocks.length]).toEqual([
    "blue",
    2,
    8,
  ]);

  const gone = page(removeBlock(tree(), "l"), start.shapes);
  const settled = merge(gone, yours, repairDrawing)!;
  expect(settled.blocks).toEqual(gone.blocks);
  expect(settled.shapes.length).toBe(2);
  expect(repairDrawing(start)).toBe(start);
  expect(
    repairDrawing(
      page([newBlock("a", "block", "b"), newBlock("b", "block", "a")]),
    ),
  ).toBeNull();
  expect(repairDrawing(page([at("a", 0), at("a", 5)]))).toBeNull();
});
