import { z } from "zod";

import { DRAWING_LIMITS } from "./drawing";

/**
 * Edits as small operations, so two people changing different parts of a drawing
 * keep both changes. A path walks the document by key; items of a list that
 * have an id are named by it, so a change still finds its item after others
 * were added or removed around it.
 */
const zPath = z
  .array(
    z.union([
      z.number().int().min(0),
      z
        .string()
        .max(60)
        .refine((k) => k !== "__proto__"),
    ]),
  )
  .max(12);
export const zOp = z.union([
  z.object({ path: zPath, gone: z.literal(true) }),
  z.object({
    path: zPath,
    order: z.array(z.string().max(60)).max(DRAWING_LIMITS.shapes),
  }),
  z.object({ path: zPath, value: z.json() }),
]);
export const zOps = z.array(zOp).max(20_000);
export type Op = z.infer<typeof zOp>;
type Path = Op["path"];
type Json = z.infer<ReturnType<typeof z.json>>;
type Fields = Record<string, unknown>;

const isFields = (v: unknown): v is Fields =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const idOf = (v: unknown) =>
  isFields(v) && typeof v.id === "string" ? v.id : null;

/** The ids of a list whose items all have one of their own; null for any other list */
function idsOf(list: unknown[]): string[] | null {
  const ids: string[] = [];
  for (const item of list) {
    const id = idOf(item);
    if (id === null) return null;
    ids.push(id);
  }
  return new Set(ids).size === ids.length ? ids : null;
}

/** What turns `a` into `b` */
export function diff(
  a: unknown,
  b: unknown,
  path: Path = [],
  out: Op[] = [],
): Op[] {
  if (a === b) return out;
  if (Array.isArray(a) && Array.isArray(b)) {
    const from = idsOf(a);
    const to = idsOf(b);
    if (from && to && from.length + to.length > 0) {
      const old = new Map(from.map((id, i) => [id, a[i] as unknown]));
      const kept = new Set(to);
      for (const id of from)
        if (!kept.has(id)) out.push({ path: [...path, id], gone: true });
      const order = from.filter((id) => kept.has(id));
      to.forEach((id, i) => {
        if (old.has(id)) diff(old.get(id), b[i], [...path, id], out);
        else {
          order.push(id);
          out.push({ path: [...path, id], value: b[i] as Json });
        }
      });
      if (order.some((id, i) => id !== to[i])) out.push({ path, order: to });
      return out;
    }
    if (a.length === b.length) {
      a.forEach((item, i) => diff(item, b[i], [...path, i], out));
      return out;
    }
  } else if (isFields(a) && isFields(b)) {
    for (const key of Object.keys(a)) {
      if (!Object.hasOwn(b, key))
        out.push({ path: [...path, key], gone: true });
    }
    for (const key of Object.keys(b)) {
      if (Object.hasOwn(a, key)) diff(a[key], b[key], [...path, key], out);
      else out.push({ path: [...path, key], value: b[key] as Json });
    }
    return out;
  }
  out.push({ path, value: b as Json });
  return out;
}

/** Operations gathered by path, so a list is copied once however many of its items change */
type Change = { op?: Op; order?: string[]; kids: Map<string | number, Change> };

/** Changes to things that no longer exist are skipped */
export function apply<T>(doc: T, ops: readonly Op[]): T {
  if (ops.length === 0) return doc;
  const root: Change = { kids: new Map() };
  for (const op of ops) {
    let at = root;
    for (const key of op.path) {
      let next = at.kids.get(key);
      if (!next) at.kids.set(key, (next = { kids: new Map() }));
      at = next;
    }
    if ("order" in op) at.order = op.order;
    else at.op = op;
  }
  return change(doc, root) as T;
}

function change(node: unknown, { op, order, kids }: Change): unknown {
  let next = op && "value" in op ? op.value : node;
  if (kids.size > 0)
    next = Array.isArray(next)
      ? changeList(next, kids)
      : changeFields(next, kids);
  if (order && Array.isArray(next)) {
    const rank = new Map(order.map((id, i) => [id, i]));
    const at = (item: unknown) => rank.get(idOf(item) ?? "") ?? Infinity;
    next = next
      .map((item: unknown) => ({ item, at: at(item) }))
      .sort((a, b) => (a.at === b.at ? 0 : a.at - b.at))
      .map((x) => x.item);
  }
  return next;
}

function changeFields(node: unknown, kids: Change["kids"]) {
  if (!isFields(node)) return node;
  const next = { ...node };
  for (const [key, c] of kids) {
    if (c.op && "gone" in c.op) delete next[key];
    else if (Object.hasOwn(next, key) || (c.op && "value" in c.op)) {
      next[key] = change(next[key], c);
    }
  }
  return next;
}

function changeList(list: unknown[], kids: Change["kids"]) {
  const next = [...list];
  const at = new Map(list.map((item, i) => [idOf(item), i]));
  const gone = new Set<number>();
  for (const [key, c] of kids) {
    const i = typeof key === "number" ? key : (at.get(key) ?? -1);
    if (i >= 0 && i < list.length) {
      if (c.op && "gone" in c.op) gone.add(i);
      else next[i] = change(next[i], c);
    } else if (typeof key === "string" && c.op && "value" in c.op)
      next.push(change(null, c));
  }
  return gone.size > 0 ? next.filter((_, i) => !gone.has(i)) : next;
}

/** Puts one person's edits on top of a document others have changed meanwhile. `fix` settles clashes. */
export const merge = <T>(
  doc: T,
  ops: readonly Op[],
  fix: (doc: T) => T | null,
) => (ops.length === 0 ? doc : fix(apply(doc, ops)));
