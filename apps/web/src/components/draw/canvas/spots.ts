import {
  type Block,
  type BlockSpot,
  branchOf,
  layoutDrawing,
  topOf,
  type TreeLook,
} from "$/lib/draw";

const layouts = new WeakMap<readonly Block[], Map<string, BlockSpot>>();
/** Where every block stands. Worked out once for every list of blocks. */
export function spotsOf(blocks: readonly Block[]) {
  let spots = layouts.get(blocks);
  if (!spots) {
    spots = layoutDrawing(blocks);
    layouts.set(blocks, spots);
  }
  return spots;
}

const looks = new WeakMap<readonly Block[], Map<string, TreeLook>>();
/** The line style and direction of the tree a block is in. */
export function treeLook(blocks: readonly Block[], id: string): TreeLook {
  let known = looks.get(blocks);
  if (!known) looks.set(blocks, (known = new Map()));
  let look = known.get(id);
  if (!look) {
    const { lines, flow } = topOf(blocks, id) ?? {
      lines: "curved",
      flow: "down",
    };
    known.set(id, (look = { lines, flow }));
  }
  return look;
}

let last: { blocks: readonly Block[]; id: string; ids: Set<string> } | null =
  null;
/** A block and all below it. While one is dragged this is asked again and again. */
export function branchNow(blocks: readonly Block[], id: string) {
  if (last?.blocks !== blocks || last.id !== id)
    last = { blocks, id, ids: branchOf(blocks, id) };
  return last.ids;
}
