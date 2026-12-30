import { describe, expect, test } from "bun:test";

import { ALL_TOOLS, type Section, SECTIONS } from "@/lib/catalog";

import { type Box, layoutMap, type MapLayout, wireThrough } from "./layout";
import { nearest, type Way } from "./nearest";

/** What a 1280x720 window leaves under the header. */
const ROOM = { width: 1232, height: 638 };

const boxesOf = ({ hub, sections }: MapLayout) => [
  { path: "/", ...(hub as Box) },
  ...sections.flatMap((s) => [s, ...s.tools]),
];
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

const collisions = (map: MapLayout) => {
  const boxes = boxesOf(map);
  return boxes.flatMap((a, i) =>
    boxes
      .slice(i + 1)
      .filter((b) => overlap(a, b))
      .map((b) => `${a.path} on ${b.path}`),
  );
};

describe("map layout", () => {
  const map = layoutMap(SECTIONS, ROOM);

  test("has every section and every tool once", () => {
    const paths = boxesOf(map).map((b) => b.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const { path } of ALL_TOOLS) expect(paths).toContain(path);
  });

  test("fits a 1280x720 window without scrolling", () => {
    expect(map).toMatchObject(ROOM);
    for (const box of boxesOf(map)) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(ROOM.width);
      expect(box.y + box.height).toBeLessThanOrEqual(ROOM.height);
    }
  });

  test.each([
    ROOM,
    { width: 1072, height: 480 },
    { width: 2500, height: 1300 },
  ])("nothing overlaps in %p", (room) => {
    expect(collisions(layoutMap(SECTIONS, room))).toEqual([]);
  });

  test("grows when there are more tools than fit", () => {
    const many: Section[] = SECTIONS.map((s) => ({
      ...s,
      tools: Array.from({ length: 30 }, (_, i) => ({
        ...s.tools[0]!,
        path: `/${s.id}/${i}`,
      })),
    }));
    const big = layoutMap(many, ROOM);
    expect(big.height).toBeGreaterThan(ROOM.height);
    expect(big.width).toBeGreaterThan(ROOM.width);
    expect(collisions(big)).toEqual([]);
    expect(
      Math.min(...boxesOf(big).map((b) => Math.min(b.x, b.y))),
    ).toBeGreaterThanOrEqual(0);
  });

  test("wires are drawn with real numbers", () => {
    for (const s of map.sections)
      for (const { wire } of [s, ...s.tools]) {
        expect(wire).toStartWith("M");
        expect(wire).not.toContain("NaN");
      }
    expect(
      wireThrough([
        [0, 0],
        [0, 0],
        [10, 0],
      ]),
    ).toBe("M0 0L10 0");
  });
});

describe("arrow keys", () => {
  const boxes = boxesOf(layoutMap(SECTIONS, ROOM));
  const step = (from: string, way: Way) =>
    boxes[
      nearest(
        boxes.find((b) => b.path === from)!,
        boxes,
        way,
      )
    ]?.path;

  test("walk down a column and up again", () => {
    expect(step("/pdf/merge", "ArrowDown")).toBe("/pdf/split");
    expect(step("/pdf/split", "ArrowUp")).toBe("/pdf/merge");
  });

  test("go out from the middle to a section and its tools", () => {
    const sections = SECTIONS.map((s) => `/${s.id}`);
    expect(sections).toContain(step("/", "ArrowLeft")!);
    expect(sections).toContain(step("/", "ArrowRight")!);
    expect(step("/pdf", "ArrowLeft")).toStartWith("/pdf/");
    expect(step("/image", "ArrowRight")).toStartWith("/image/");
  });

  test("reach every node from the middle", () => {
    const seen = new Set(["/"]);
    for (const path of seen)
      for (const way of [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ] as const) {
        const next = step(path, way);
        if (next) seen.add(next);
      }
    expect([...seen].toSorted()).toEqual(boxes.map((b) => b.path).toSorted());
  });

  test("stop at the edge", () => {
    expect(nearest(boxes[0]!, [boxes[0]!], "ArrowUp")).toBe(-1);
  });
});
