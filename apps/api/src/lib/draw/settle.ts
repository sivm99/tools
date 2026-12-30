import type { Block, Drawing } from "./drawing";
import { heldBy, shift } from "./edit";
import { APART, type Area, shapeArea, structures, within } from "./layout";

/** A structure with the words around it, or the whole box it stands in */
function surroundings(
  d: Drawing,
  root: string,
  area: Area,
  not: Area,
): Set<string> {
  const box = d.shapes.find((s) => {
    const room = shapeArea(s);
    return s.kind === "box" && within(area, room) && !within(not, room);
  });
  if (box) return heldBy(d, box.id).add(root);
  const ids = new Set([root]);
  for (const s of d.shapes) {
    if (s.kind === "box") continue;
    const { x0, y0, x1, y1 } = shapeArea(s);
    const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
    if (
      x > area.x0 - 40 &&
      x < area.x1 + 40 &&
      y > area.y0 - 160 &&
      y < area.y1 + 60
    )
      ids.add(s.id);
  }
  return ids;
}

/**
 * After an edit made a structure bigger: the ones it grew into step aside, with
 * their headings. Structures that already lay over each other are left alone.
 */
export function makeRoom(before: Drawing, after: Drawing): Drawing {
  const was = structures(before.blocks);
  const queue = [...structures(after.blocks)]
    .filter(([id, a]) => {
      const b = was.get(id);
      return b && (a.x0 < b.x0 || a.x1 > b.x1 || a.y0 < b.y0 || a.y1 > b.y1);
    })
    .map(([id]) => id);
  const settled = new Set<string>();
  let next = after;
  for (const id of queue) {
    settled.add(id);
    const now = structures(next.blocks);
    const a = now.get(id)!;
    const old = was.get(id)!;
    for (const [other, b] of now) {
      const from = was.get(other);
      if (settled.has(other) || !from) continue;
      const gap = Math.min(
        APART,
        Math.max(
          from.x0 - old.x1,
          old.x0 - from.x1,
          from.y0 - old.y1,
          old.y0 - from.y1,
        ),
      );
      // these two lay over each other before
      if (gap < 0) continue;
      if (
        b.x0 >= a.x1 + gap ||
        b.x1 <= a.x0 - gap ||
        b.y0 >= a.y1 + gap ||
        b.y1 <= a.y0 - gap
      ) {
        continue;
      }
      const [dx, dy] =
        from.x0 >= old.x1
          ? [a.x1 + gap - b.x0, 0]
          : from.x1 <= old.x0
            ? [a.x0 - gap - b.x1, 0]
            : from.y0 >= old.y1
              ? [0, a.y1 + gap - b.y0]
              : [0, a.y0 - gap - b.y1];
      next = shift(next, surroundings(next, other, b, a), dx, dy);
      queue.push(other);
    }
  }
  return next;
}

/**
 * Edits that are fine alone can clash together: blocks whose upper block was
 * removed go with it. Null when blocks ended up below themselves: that edit has
 * to be refused.
 */
export function repairDrawing(d: Drawing): Drawing | null {
  const byId = new Map(d.blocks.map((b) => [b.id, b]));
  if (byId.size !== d.blocks.length) return null;
  if (new Set(d.shapes.map((s) => s.id)).size !== d.shapes.length) return null;
  // true = hangs from a top block, false = something above it is gone
  const fate = new Map<string, boolean>();
  for (const b of d.blocks) {
    const path = new Set<string>();
    let here: Block | undefined = b;
    while (here && here.parent !== null && !fate.has(here.id)) {
      if (path.has(here.id)) return null;
      path.add(here.id);
      here = byId.get(here.parent);
    }
    const safe = here !== undefined && (fate.get(here.id) ?? true);
    for (const id of path) fate.set(id, safe);
  }
  const blocks = d.blocks.filter((b) => fate.get(b.id) ?? true);
  return blocks.length === d.blocks.length ? d : { ...d, blocks };
}
