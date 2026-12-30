import { expect, test } from "bun:test";

import {
  inFractions,
  moved,
  pulled,
  readArea,
  savedSize,
  shaped,
  toPixels,
  writeArea,
} from "./crop-math";

const photo = { width: 1600, height: 900 };
const area = { x: 0.2, y: 0.2, w: 0.4, h: 0.4 };

test("survives the trip through the URL, and nonsense in it", () => {
  expect(readArea(writeArea(area))).toEqual(area);
  const odd = readArea("7,-3,9,0");
  expect(odd.x + odd.w).toBeLessThanOrEqual(1);
  expect(odd.y).toBe(0);
  expect(odd.h).toBeGreaterThan(0);
});

test("moving stops at the edges", () => {
  expect(moved(area, 5, -5)).toEqual({ ...area, x: 0.6, y: 0 });
});

test("pulling a side leaves the other side alone", () => {
  const left = pulled(area, { x: -1, y: 0 }, -0.1, 0.3, null);
  expect(left.x).toBeCloseTo(0.1);
  expect(left.x + left.w).toBeCloseTo(0.6);
  expect(left.h).toBe(area.h);
});

test("a ratio holds from every grip and never leaves the picture", () => {
  const shape = inFractions(1, photo);
  const start = shaped(area, shape);
  for (const x of [-1, 0, 1] as const)
    for (const y of [-1, 0, 1] as const) {
      if (!x && !y) continue;
      for (const by of [-2, -0.1, 0.1, 2]) {
        const next = pulled(start, { x, y }, by, by, shape);
        expect(next.w / next.h).toBeCloseTo(shape);
        expect(next.x).toBeGreaterThanOrEqual(-1e-9);
        expect(next.y).toBeGreaterThanOrEqual(-1e-9);
        expect(next.x + next.w).toBeLessThanOrEqual(1 + 1e-9);
        expect(next.y + next.h).toBeLessThanOrEqual(1 + 1e-9);
      }
    }
});

test("a square is square to the pixel, and a passport photo is 413 × 531", () => {
  const square = toPixels(shaped(area, inFractions(1, photo)), photo, 1);
  expect(square.width).toBe(square.height);
  const ratio = 413 / 531;
  const cut = toPixels(shaped(area, inFractions(ratio, photo)), photo, ratio);
  expect(savedSize(cut, 413, ratio)).toEqual({ width: 413, height: 531 });
});
