import {
  type Block,
  bound,
  type Drawing,
  type Side,
  type TreeLook,
} from "./drawing";
import {
  APART,
  type Area,
  BLOCK,
  type BlockSpot,
  childrenOf,
  layoutDrawing,
  shapeArea,
  structures,
  within,
} from "./layout";

/** A block and everything below it */
export function branchOf(blocks: readonly Block[], id: string): Set<string> {
  const kids = childrenOf(blocks);
  const all = new Set([id]);
  for (const at of all) for (const k of kids.get(at) ?? []) all.add(k.id);
  return all;
}

/** The block at the top of the tree this one is in */
export function topOf(blocks: readonly Block[], id: string): Block | undefined {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  let at = byId.get(id);
  while (at && at.parent !== null) at = byId.get(at.parent);
  return at;
}
/** How a tree looks, to hand on to a branch that leaves it */
function lookOf(blocks: readonly Block[], id: string): Partial<TreeLook> {
  const top = topOf(blocks, id);
  return top ? { lines: top.lines, flow: top.flow } : {};
}

/** The side with fewer blocks, left first */
export function freeSide(blocks: readonly Block[], parent: string): Side {
  const count = (side: Side) =>
    blocks.filter((b) => b.parent === parent && b.side === side).length;
  return count("left") <= count("right") ? "left" : "right";
}

export function removeBlock(blocks: readonly Block[], id: string) {
  const gone = branchOf(blocks, id);
  return blocks.filter((b) => !gone.has(b.id));
}

/** Hangs a block, with everything below it, under another. Not under its own branch. */
export function linkBlock(
  blocks: Block[],
  id: string,
  parent: string,
  side: Side,
): Block[] {
  const block = blocks.find((b) => b.id === id);
  if (!block || branchOf(blocks, id).has(parent)) return blocks;
  return [
    ...blocks.filter((b) => b !== block),
    { ...block, parent, side, dx: 0, dy: 0 },
  ];
}

/** Puts a block at a point. Crossing the middle of the block above changes its side. */
export function placeBlock(
  blocks: Block[],
  id: string,
  x: number,
  y: number,
): Block[] {
  const block = blocks.find((b) => b.id === id);
  if (!block) return blocks;
  const up =
    block.parent === null ? undefined : layoutDrawing(blocks).get(block.parent);
  const side =
    up && block.side !== "below" ? (x < up.x ? "left" : "right") : block.side;
  const put = (change: Partial<Block>) =>
    blocks.map((b) => (b === block ? { ...block, side, ...change } : b));
  const now = layoutDrawing(put({})).get(id)!;
  return put({
    dx: bound(block.dx + x - now.x),
    dy: bound(block.dy + y - now.y),
  });
}

/** Cuts the line to the block above and leaves the block where it is */
export function unlinkBlock(blocks: Block[], id: string): Block[] {
  const spot = layoutDrawing(blocks).get(id);
  if (!spot) return blocks;
  const look = lookOf(blocks, id);
  return blocks.map((b): Block =>
    b.id === id
      ? {
          ...b,
          ...look,
          parent: null,
          side: "below",
          dx: bound(spot.x),
          dy: bound(spot.y),
        }
      : b,
  );
}

/** A second copy of a block and everything below it, beside the first */
export function copyBlock(
  blocks: Block[],
  id: string,
  newId: () => string,
): Block[] {
  const branch = branchOf(blocks, id);
  const names = new Map([...branch].map((old) => [old, newId()]));
  const copies = blocks
    .filter((b) => branch.has(b.id))
    .map((b) => {
      const copy = { ...b, id: names.get(b.id)! };
      if (b.id !== id) return { ...copy, parent: names.get(b.parent!)! };
      if (b.parent !== null) return { ...copy, dx: 0, dy: 0 };
      const { x0, x1 } = structures(blocks).get(id)!;
      return { ...copy, dx: bound(b.dx + x1 - x0 + APART) };
    });
  return [...blocks, ...copies];
}

/** What a shape takes along when it moves: a box takes everything that lies inside it */
export function heldBy(d: Drawing, id: string): Set<string> {
  const all = new Set([id]);
  const box = d.shapes.find((s) => s.id === id);
  if (box?.kind !== "box") return all;
  const area = shapeArea(box);
  for (const s of d.shapes) if (within(shapeArea(s), area)) all.add(s.id);
  for (const [root, room] of structures(d.blocks))
    if (within(room, area)) all.add(root);
  return all;
}

/** Without the blocks that already come along with one above them */
export function topmost(
  blocks: readonly Block[],
  ids: ReadonlySet<string>,
): Set<string> {
  const tops = new Set(ids);
  for (const b of blocks) {
    if (ids.has(b.id))
      for (const below of branchOf(blocks, b.id))
        if (below !== b.id) tops.delete(below);
  }
  return tops;
}

/** Everything an area covers, for picking many at once */
export function idsWithin(d: Drawing, area: Area): string[] {
  const inside =
    d.blocks.length > 0
      ? layoutDrawing(d.blocks)
      : new Map<string, BlockSpot>();
  return [
    ...d.blocks.filter((b) => {
      const s = inside.get(b.id)!;
      const half = BLOCK.width / 2;
      return within(
        { x0: s.x - half, x1: s.x + half, y0: s.y, y1: s.y + s.h },
        area,
      );
    }),
    ...d.shapes.filter((s) => within(shapeArea(s), area)),
  ].map((x) => x.id);
}

/** Moves shapes, and blocks with everything below them. `ids` must be the topmost ones. */
export function shift(
  d: Drawing,
  ids: ReadonlySet<string>,
  dx: number,
  dy: number,
): Drawing {
  if (dx === 0 && dy === 0) return d;
  const blocks = d.blocks.some((b) => ids.has(b.id))
    ? d.blocks.map((b) =>
        ids.has(b.id)
          ? { ...b, dx: bound(b.dx + dx), dy: bound(b.dy + dy) }
          : b,
      )
    : // the same list, so nobody works out the places of the blocks again
      d.blocks;
  return {
    ...d,
    blocks,
    shapes: d.shapes.map((s) =>
      ids.has(s.id) ? { ...s, x: bound(s.x + dx), y: bound(s.y + dy) } : s,
    ),
  };
}
