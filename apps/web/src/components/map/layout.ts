import type { Section, SectionId } from "@/lib/catalog";

export type Box = { x: number; y: number; width: number; height: number };
type Point = readonly [x: number, y: number];

export type MapNode = Box & { path: string; wire: string };
export type MapSection = MapNode & {
  id: SectionId;
  side: Side;
  tools: MapNode[];
};
export type MapLayout = {
  width: number;
  height: number;
  hub: Box;
  sections: MapSection[];
};
/** Left of the middle, or right of it. */
type Side = -1 | 1;

const HUB = { width: 132, height: 64 };
const SECTION = { width: 92, height: 48 };
const LINK = 52;
/** From a trunk to the tools that hang from it. */
const TWIG = 15;
const BETWEEN = 26;
const GAP = 34;
const EDGE = 12;
const ROW = { least: 36, most: 50 };
const TOOL = { least: 150, most: 214 };
const LONGEST_COLUMN = 8;
const BEND = 7;

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));

/** Draw is a section and its only tool in one, so it hangs nothing from itself. */
const hanging = ({ id, tools }: Section) =>
  tools.filter(({ path }) => path !== `/${id}`);

const columnsOf = (tools: number) =>
  Math.max(1, Math.ceil(tools / LONGEST_COLUMN));
const rowsOf = (tools: number) => Math.ceil(tools / columnsOf(tools));

type Plan = { section: Section; columns: number; rows: number };

/** The tallest first, each to the side with more room; then every side in the order of the catalog. */
function share(plans: Plan[]) {
  const sides: Record<Side, Plan[]> = { [-1]: [], 1: [] };
  const tall = (side: Plan[]) => side.reduce((n, p) => n + p.rows + 1, 0);
  for (const plan of plans.toSorted((a, b) => b.rows - a.rows))
    (tall(sides[-1]) <= tall(sides[1]) ? sides[-1] : sides[1]).push(plan);
  const inOrder = (side: Plan[]) => plans.filter((p) => side.includes(p));
  return { left: inOrder(sides[-1]), right: inOrder(sides[1]) };
}

const n = (value: number) => Math.round(value * 10) / 10;

/** Straight lines from point to point with soft corners. */
export function wireThrough(points: Point[]) {
  const [start, ...rest] = points.filter(
    (p, i) =>
      i === 0 || p[0] !== points[i - 1]![0] || p[1] !== points[i - 1]![1],
  );
  let d = `M${n(start![0])} ${n(start![1])}`;
  rest.forEach(([x, y], i) => {
    const [fromX, fromY] = i ? rest[i - 1]! : start!;
    const next = rest[i + 1];
    if (!next) {
      d += `L${n(x)} ${n(y)}`;
      return;
    }
    const before = Math.hypot(x - fromX, y - fromY);
    const after = Math.hypot(next[0] - x, next[1] - y);
    const bend = Math.min(BEND, before / 2, after / 2);
    const inX = x - ((x - fromX) / before) * bend;
    const inY = y - ((y - fromY) / before) * bend;
    const outX = x + ((next[0] - x) / after) * bend;
    const outY = y + ((next[1] - y) / after) * bend;
    d += `L${n(inX)} ${n(inY)}Q${n(x)} ${n(y)} ${n(outX)} ${n(outY)}`;
  });
  return d;
}

const heightOf = (plans: Plan[], row: number) =>
  plans.reduce((sum, p) => sum + Math.max(p.rows * row, SECTION.height), 0) +
  Math.max(0, plans.length - 1) * GAP;

/**
 * Where everything on the map goes in a room of this size: Tools in the middle, sections on both
 * sides, their tools further out. Grows past the room only when the tools can't fit in it.
 */
export function layoutMap(
  sections: readonly Section[],
  room: { width: number; height: number },
): MapLayout {
  const { left, right } = share(
    sections.map((section) => ({
      section,
      columns: columnsOf(hanging(section).length),
      rows: rowsOf(hanging(section).length),
    })),
  );
  const sides = [left, right];
  const free = room.height - EDGE * 2;
  const row = Math.floor(
    clamp(
      Math.min(
        ...sides.map(
          (plans) =>
            (free - Math.max(0, plans.length - 1) * GAP) /
            plans.reduce((sum, p) => sum + Math.max(p.rows, 1), 0),
        ),
      ),
      ROW.least,
      ROW.most,
    ),
  );
  const most = Math.max(...sections.map((s) => columnsOf(hanging(s).length)));
  const toTools = HUB.width / 2 + LINK + SECTION.width + TWIG * 2;
  const tool = Math.floor(
    clamp(
      (room.width / 2 - EDGE - toTools - (most - 1) * BETWEEN) / most,
      TOOL.least,
      TOOL.most,
    ),
  );
  const half = toTools + most * tool + (most - 1) * BETWEEN + EDGE;
  const width = Math.max(room.width, half * 2);
  const tallest = Math.max(...sides.map((plans) => heightOf(plans, row)));
  const height = Math.max(room.height, tallest + EDGE * 2);
  const middle: Point = [width / 2, height / 2];

  const place = (plans: Plan[], side: Side): MapSection[] => {
    /** A box by how far from the middle its inner edge is. */
    const box = (far: number, y: number, wide: number, high: number): Box => ({
      x: middle[0] + side * far - (side < 0 ? wide : 0),
      y,
      width: wide,
      height: high,
    });
    const at = (far: number, y: number): Point => [middle[0] + side * far, y];
    let top = middle[1] - heightOf(plans, row) / 2;
    return plans.map(({ section, rows }) => {
      const high = Math.max(rows * row, SECTION.height);
      const y = top + high / 2;
      const inner = HUB.width / 2 + LINK;
      const outer = inner + SECTION.width;
      const roof = top - GAP / 4;
      const firstRow = y - (rows * row) / 2;
      top += high + GAP;
      const hubEdge = at(HUB.width / 2, middle[1]);
      const [endX] = at(inner, y);
      const pull = side * LINK * 0.6;
      return {
        id: section.id,
        path: `/${section.id}`,
        side,
        ...box(inner, y - SECTION.height / 2, SECTION.width, SECTION.height),
        wire: `M${n(hubEdge[0])} ${n(hubEdge[1])}C${n(hubEdge[0] + pull)} ${n(hubEdge[1])} ${n(endX - pull)} ${n(y)} ${n(endX)} ${n(y)}`,
        tools: hanging(section).map(({ path }, i) => {
          const column = Math.floor(i / rows);
          const start = outer + TWIG * 2 + column * (tool + BETWEEN);
          const rowTop = firstRow + (i % rows) * row;
          const line = rowTop + row / 2;
          const trunk = outer + TWIG;
          const overRoof =
            column > 0
              ? [
                  at(trunk, roof),
                  at(start - TWIG, roof),
                  at(start - TWIG, line),
                ]
              : [at(trunk, line)];
          return {
            path,
            ...box(start, rowTop + 1, tool, row - 2),
            wire: wireThrough([
              at(outer, y),
              at(trunk, y),
              ...overRoof,
              at(start, line),
            ]),
          };
        }),
      };
    });
  };

  return {
    width,
    height,
    hub: {
      x: middle[0] - HUB.width / 2,
      y: middle[1] - HUB.height / 2,
      ...HUB,
    },
    sections: [...place(left, -1), ...place(right, 1)].toSorted(
      (a, b) =>
        sections.findIndex((s) => s.id === a.id) -
        sections.findIndex((s) => s.id === b.id),
    ),
  };
}
