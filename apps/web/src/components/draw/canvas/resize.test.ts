import { expect, test } from "bun:test";

import { newShape } from "$/lib/draw";

import { pulled } from "./resize";

const box = newShape("a", "box", 10, 20, { w: 100, h: 60 });

test("the corner across from the one being pulled stays where it is", () => {
  expect(pulled(box, "se", 150, 120)).toEqual({ w: 140, h: 100, x: 10, y: 20 });
  expect(pulled(box, "nw", 0, 0)).toEqual({ w: 110, h: 80, x: 0, y: 0 });
});

test("a shape can't be pulled inside out", () => {
  expect(pulled(box, "nw", 500, 500)).toEqual({ w: 24, h: 24, x: 86, y: 56 });
});

test("an arrow keeps its other end", () => {
  const arrow = newShape("b", "arrow", 0, 0, { w: 100, h: 0 });
  expect(pulled(arrow, "start", 20, 30)).toEqual({
    x: 20,
    y: 30,
    w: 80,
    h: -30,
  });
  expect(pulled(arrow, "end", 20, 30)).toEqual({ w: 20, h: 30 });
});
