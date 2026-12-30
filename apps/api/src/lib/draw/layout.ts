import { type Block, type Drawing, type Shape, type Side } from "./drawing";

const LINE_FIELDS = ["email", "phone", "note"] as const;
export type BlockLine = {
  field: (typeof LINE_FIELDS)[number];
  text: string;
  rows: number;
};

/** What a card shows under its title. A role stands beside the name, so it takes no line. */
export function blockLines(b: Block): BlockLine[] {
  return LINE_FIELDS.flatMap((field) => {
    const text = b[field].trim();
    if (text === "") return [];
    const wraps = text
      .split("\n")
      .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 24)), 0);
    return [{ field, text, rows: field === "note" ? Math.min(6, wraps) : 1 }];
  });
}

export const BLOCK = {
  width: 200,
  title: 68,
  line: 18,
  gapX: 28,
  gapY: 88,
} as const;
/** Between blocks of a tree that grows sideways */
const ACROSS = { gapX: 72, gapY: 20 } as const;

export function blockHeight(b: Block) {
  const rows = blockLines(b).reduce((n, line) => n + line.rows, 0);
  return BLOCK.title + (rows > 0 ? rows * BLOCK.line + 14 : 0);
}

/** `x` is the middle of the block, `y` its top */
export type BlockSpot = { x: number; y: number; h: number };

export function childrenOf(blocks: readonly Block[]) {
  const kids = new Map<string | null, Block[]>();
  for (const b of blocks) {
    const list = kids.get(b.parent);
    if (list) list.push(b);
    else kids.set(b.parent, [b]);
  }
  return kids;
}

/** How far a block and everything below it reach to each side of its middle */
type Reach = { left: number; right: number; at: Map<string, number> };

function measureAll(kids: ReturnType<typeof childrenOf>) {
  const reaches = new Map<string, Reach>();
  const measure = (b: Block): Reach => {
    const at = new Map<string, number>();
    const below = (kids.get(b.id) ?? []).map((k) => ({ k, reach: measure(k) }));
    const on = (side: Side) => below.filter((c) => c.k.side === side);
    const straight = on("below");
    const width = straight.reduce(
      (w, c) => w + c.reach.left + c.reach.right,
      Math.max(0, straight.length - 1) * BLOCK.gapX,
    );
    let x = -width / 2;
    for (const { k, reach } of straight) {
      at.set(k.id, x + reach.left);
      x += reach.left + reach.right + BLOCK.gapX;
    }
    const start = straight.length > 0 ? width / 2 + BLOCK.gapX : BLOCK.gapX / 2;
    let right = start;
    for (const { k, reach } of on("right")) {
      at.set(k.id, right + reach.left);
      right += reach.left + reach.right + BLOCK.gapX;
    }
    let left = start;
    for (const { k, reach } of on("left").toReversed()) {
      at.set(k.id, -left - reach.right);
      left += reach.left + reach.right + BLOCK.gapX;
    }
    const reach = {
      left: Math.max(BLOCK.width / 2, left - BLOCK.gapX, width / 2),
      right: Math.max(BLOCK.width / 2, right - BLOCK.gapX, width / 2),
      at,
    };
    reaches.set(b.id, reach);
    return reach;
  };

  for (const root of kids.get(null) ?? []) measure(root);
  return reaches;
}

/** A tree that grows to both sides of its top block, with each branch in the middle of what it holds */
function placeAcross(
  root: Block,
  kids: ReturnType<typeof childrenOf>,
  spots: Map<string, BlockSpot>,
) {
  const heights = new Map<string, number>();
  const total = (list: readonly Block[]) =>
    list.reduce(
      (sum, b) => sum + heights.get(b.id)!,
      Math.max(0, list.length - 1) * ACROSS.gapY,
    );
  const measure = (b: Block) => {
    const below = kids.get(b.id) ?? [];
    for (const k of below) measure(k);
    heights.set(b.id, Math.max(blockHeight(b), total(below)));
  };
  const fan = (list: readonly Block[], from: BlockSpot, way: 1 | -1) => {
    let y = from.y + from.h / 2 - total(list) / 2;
    for (const b of list) {
      const h = blockHeight(b);
      const room = heights.get(b.id)!;
      const spot = {
        x: from.x + way * (BLOCK.width + ACROSS.gapX) + b.dx,
        y: y + (room - h) / 2 + b.dy,
        h,
      };
      spots.set(b.id, spot);
      fan(kids.get(b.id) ?? [], spot, way);
      y += room + ACROSS.gapY;
    }
  };
  for (const b of kids.get(root.id) ?? []) measure(b);
  const spot = { x: root.dx, y: root.dy, h: blockHeight(root) };
  spots.set(root.id, spot);
  const below = kids.get(root.id) ?? [];
  const isLeft = (b: Block) => b.side === "left";
  fan(below.filter(isLeft), spot, -1);
  fan(
    below.filter((b) => !isLeft(b)),
    spot,
    1,
  );
}

/** Gives every block its place: left ones left of the block above, right ones right of it */
export function layoutDrawing(
  blocks: readonly Block[],
): Map<string, BlockSpot> {
  const kids = childrenOf(blocks);
  const reaches = measureAll(kids);
  const spots = new Map<string, BlockSpot>();
  const place = (b: Block, x: number, y: number) => {
    const spot = { x: x + b.dx, y: y + b.dy, h: blockHeight(b) };
    spots.set(b.id, spot);
    const { at } = reaches.get(b.id)!;
    for (const k of kids.get(b.id) ?? []) {
      place(k, spot.x + at.get(k.id)!, spot.y + spot.h + BLOCK.gapY);
    }
  };
  // structures don't move each other: headings and boxes around them stay right
  for (const root of kids.get(null) ?? []) {
    if (root.flow === "across") placeAcross(root, kids, spots);
    else place(root, 0, 0);
  }
  return spots;
}

// ── several structures on one page, and what is drawn around them ──
export type Area = { x0: number; y0: number; x1: number; y1: number };
/** Free space between two structures */
export const APART = BLOCK.gapX * 2;

/** The room each structure takes, by the block at its top */
export function structures(
  blocks: readonly Block[],
  spots = layoutDrawing(blocks),
) {
  const kids = childrenOf(blocks);
  const areas = new Map<string, Area>();
  for (const root of kids.get(null) ?? []) {
    const area = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const all = [root];
    for (const b of all) {
      const s = spots.get(b.id)!;
      area.x0 = Math.min(area.x0, s.x - BLOCK.width / 2);
      area.x1 = Math.max(area.x1, s.x + BLOCK.width / 2);
      area.y0 = Math.min(area.y0, s.y);
      area.y1 = Math.max(area.y1, s.y + s.h);
      for (const k of kids.get(b.id) ?? []) all.push(k);
    }
    areas.set(root.id, area);
  }
  return areas;
}

export const shapeArea = ({ x, y, w, h }: Shape): Area => ({
  x0: Math.min(x, x + w),
  y0: Math.min(y, y + h),
  x1: Math.max(x, x + w),
  y1: Math.max(y, y + h),
});
export const within = (a: Area, b: Area) =>
  a.x0 >= b.x0 && a.y0 >= b.y0 && a.x1 <= b.x1 && a.y1 <= b.y1;

/** Everything there is; null when the page is empty */
export function drawingArea(
  d: Drawing,
  spots = layoutDrawing(d.blocks),
): Area | null {
  const all = [
    ...structures(d.blocks, spots).values(),
    ...d.shapes.map(shapeArea),
  ];
  if (all.length === 0) return null;
  return all.reduce((a, b) => ({
    x0: Math.min(a.x0, b.x0),
    y0: Math.min(a.y0, b.y0),
    x1: Math.max(a.x1, b.x1),
    y1: Math.max(a.y1, b.y1),
  }));
}

/** Where another structure fits: right of everything, in line with the top of the first */
export function freePlace(d: Drawing) {
  const all = drawingArea(d);
  if (!all) return { x: 0, y: 0 };
  const first = structures(d.blocks).values().next().value;
  return { x: all.x1 + APART + BLOCK.width / 2, y: first?.y0 ?? all.y0 };
}
