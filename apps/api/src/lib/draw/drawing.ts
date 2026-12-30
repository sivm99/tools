import { z } from "zod";

/**
 * A drawing: blocks hanging under blocks, with headings, shapes and lines around them on one
 * endless page.
 */
export const DRAWING_LIMITS = {
  blocks: 500,
  /** Handwriting takes one for every stroke */
  shapes: 1500,
  /** The page has no edge anyone reaches: this is thousands of blocks each way */
  offset: 1_000_000,
  /** Letters in the path of one pen line */
  path: 3000,
  /** A whole drawing written down as JSON */
  bytes: 1_500_000,
} as const;

const zId = z.string().min(1).max(40);
const zOffset = z
  .number()
  .int()
  .min(-DRAWING_LIMITS.offset)
  .max(DRAWING_LIMITS.offset);

export const DRAW_COLORS = [
  "ink",
  "grey",
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "purple",
  "pink",
  "brown",
] as const;
export type DrawColor = (typeof DRAW_COLORS)[number];

export const zBlock = z.object({
  id: zId,
  kind: z.enum(["block", "person", "note"]),
  /** The block it hangs under; null = on its own */
  parent: zId.nullable(),
  side: z.enum(["left", "below", "right"]),
  label: z.string().max(80),
  /** What a person does */
  role: z.string().max(60),
  email: z.string().max(120),
  phone: z.string().max(30),
  note: z.string().max(500),
  /**
   * How far it was dragged from its usual place; for a block at the top, where
   * it stands. Everything below comes along.
   */
  dx: zOffset,
  dy: zOffset,
  /** Null = the usual colour of its kind */
  color: z.enum(DRAW_COLORS).nullable().default(null),
  /** How the lines of a tree run, and which way it grows. The top block decides for all of them. */
  lines: z.enum(["curved", "elbow", "straight"]).default("curved"),
  flow: z.enum(["down", "across"]).default("down"),
});
export type Block = z.infer<typeof zBlock>;
export type TreeLook = Pick<Block, "lines" | "flow">;
export type BlockKind = Block["kind"];
export type Side = Block["side"];

/** Shapes with an inside: they can be filled, and words can stand in them */
export const AREA_KINDS = [
  "box",
  "oval",
  "diamond",
  "triangle",
  "hexagon",
  "star",
  "sticky",
] as const;
export const WORD_FONTS = ["sans", "hand", "serif", "mono"] as const;
export type WordFont = (typeof WORD_FONTS)[number];
export const zStyle = z.object({
  /** How big the words and how thick the lines are; the two biggest words are headings */
  size: z.enum(["s", "m", "l", "xl"]),
  color: z.enum(DRAW_COLORS),
  fill: z.enum(["none", "light", "solid"]),
  line: z.enum(["solid", "dashed", "dotted"]),
  font: z.enum(WORD_FONTS).default("sans"),
  /** Null = where words usually stand in this kind of shape */
  align: z.enum(["left", "middle", "right"]).nullable().default(null),
});
/** How a shape looks */
export type Style = z.infer<typeof zStyle>;
export const zShape = z.object({
  id: zId,
  kind: z.enum(["text", ...AREA_KINDS, "arrow", "line", "pen", "marker"]),
  x: zOffset,
  y: zOffset,
  /** An arrow or a line ends this far from its start, so only theirs can be below zero */
  w: zOffset,
  h: zOffset,
  /** The words themselves, or the name on a box */
  text: z.string().max(300),
  ...zStyle.shape,
  /** A pen or marker line: "x y x y …", counted from its own corner */
  path: z
    .string()
    .max(DRAWING_LIMITS.path)
    .regex(/^[\d ]*$/),
});
export type Shape = z.infer<typeof zShape>;
export type ShapeKind = Shape["kind"];
export const hasInside = (kind: ShapeKind) =>
  (AREA_KINDS as readonly string[]).includes(kind);

const zBlocks = z.array(zBlock).max(DRAWING_LIMITS.blocks);
/** A drawing while people work on it together: `repairDrawing` settles what clashes */
export const zLooseDrawing = z.object({
  version: z.literal(2),
  title: z.string().max(60),
  blocks: zBlocks,
  /** Later ones lie on top */
  shapes: z.array(zShape).max(DRAWING_LIMITS.shapes),
});
export type Drawing = z.infer<typeof zLooseDrawing>;

/** A drawing that arrives whole has to hang together */
export const zDrawing = zLooseDrawing.refine(
  ({ blocks }) => isForest(blocks),
  "Every block must hang under one that exists",
);

export const emptyDrawing = (title = ""): Drawing => ({
  version: 2,
  title,
  blocks: [],
  shapes: [],
});

/** Ids are unique, parents exist and nobody hangs under themselves */
function isForest(blocks: readonly Block[]) {
  const parent = new Map(blocks.map((b) => [b.id, b.parent]));
  if (parent.size !== blocks.length) return false;
  const fine = new Set<string>();
  for (const b of blocks) {
    const path = new Set<string>();
    let at: string | null = b.id;
    while (at !== null && !fine.has(at)) {
      const up = parent.get(at);
      if (up === undefined || path.has(at)) return false;
      path.add(at);
      at = up;
    }
    for (const id of path) fine.add(id);
  }
  return true;
}

export const newBlock = (
  id: string,
  kind: BlockKind,
  parent: string | null = null,
  side: Side = "below",
): Block => ({
  id,
  kind,
  parent,
  side,
  label: "",
  role: "",
  email: "",
  phone: "",
  note: "",
  dx: 0,
  dy: 0,
  color: null,
  lines: "curved",
  flow: "down",
});

/** A small tree to start from: one block with two under it */
export function newTree(newId: () => string, x = 0, y = 0): Block[] {
  const top = { ...newBlock(newId(), "block"), dx: bound(x), dy: bound(y) };
  return [
    top,
    newBlock(newId(), "block", top.id, "left"),
    newBlock(newId(), "block", top.id, "right"),
  ];
}

/** A note says something about the block above it, so nothing hangs under it */
export const canHold = (b: Block) => b.kind !== "note";

const TITLES: Record<BlockKind, string> = {
  block: "Block",
  person: "Person",
  note: "Note",
};
export const blockTitle = (b: Block) => b.label || TITLES[b.kind];

export const bound = (n: number) =>
  Math.round(
    Math.max(-DRAWING_LIMITS.offset, Math.min(DRAWING_LIMITS.offset, n)),
  );

export const newShape = (
  id: string,
  kind: ShapeKind,
  x: number,
  y: number,
  more: Partial<Shape> = {},
): Shape => ({
  id,
  kind,
  x: bound(x),
  y: bound(y),
  w: 0,
  h: 0,
  text: "",
  size: "m",
  color: "ink",
  fill: "none",
  line: "solid",
  font: "sans",
  align: null,
  path: "",
  ...more,
});

/** A pen line through these points. A long one keeps fewer of them, so it always fits. */
export function penShape(
  id: string,
  kind: "pen" | "marker",
  points: readonly { x: number; y: number }[],
  more: Partial<Shape> = {},
): Shape {
  const x = bound(Math.min(...points.map((p) => p.x)));
  const y = bound(Math.min(...points.map((p) => p.y)));
  const right = Math.max(...points.map((p) => p.x));
  const bottom = Math.max(...points.map((p) => p.y));
  const near = (n: number) => Math.max(0, Math.round(n));
  let path: string;
  for (let skip = 1; ; skip *= 2) {
    path = points
      .filter((_, i) => i % skip === 0 || i === points.length - 1)
      .map((p) => `${near(p.x - x)} ${near(p.y - y)}`)
      .join(" ");
    if (path.length <= DRAWING_LIMITS.path) break;
  }
  return newShape(id, kind, x, y, {
    ...more,
    path,
    w: bound(right - x),
    h: bound(bottom - y),
  });
}
