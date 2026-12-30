import { type Block, branchOf } from "$/lib/draw";

import { drawingNow } from "../store/state";
import type { Point } from "./camera";

/** Blocks in someone else's hand, and how far from their place that is right now. */
type Pull = { ids: ReadonlySet<string>; dx: number; dy: number };
let pulls: Pull[] = [];
const watchers = new Set<() => void>();
const NOWHERE: Point = { x: 0, y: 0 };

export function pullOf(id: string): Point {
  for (const p of pulls) if (p.ids.has(id)) return { x: p.dx, y: p.dy };
  return NOWHERE;
}
export function setPulls(next: Pull[]) {
  const had = pulls.length > 0;
  pulls = next;
  if (had || next.length > 0) for (const watch of watchers) watch();
}
export function onPulls(watch: () => void) {
  watchers.add(watch);
  return () => void watchers.delete(watch);
}

/** Only the first move of a drag has to work out the branch. */
const branches = new Map<
  string,
  { blocks: readonly Block[]; id: string; ids: Set<string> }
>();
export function branchFor(person: string, id: string) {
  const { blocks } = drawingNow();
  const known = branches.get(person);
  if (known?.blocks === blocks && known.id === id) return known.ids;
  const ids = branchOf(blocks, id);
  branches.set(person, { blocks, id, ids });
  return ids;
}
export const forgetBranches = () => branches.clear();
