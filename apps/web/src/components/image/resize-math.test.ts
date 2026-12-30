import { expect, test } from "bun:test";

import { draggedSize, drawnSize, outputSize } from "./resize-math";

const photo = { width: 1600, height: 1200 };
const box = { width: 0, height: 0, fit: "inside", enlarge: false } as const;

test("works out the missing side", () => {
  expect(outputSize(photo, box)).toEqual(photo);
  expect(outputSize(photo, { ...box, width: 800 })).toEqual({
    width: 800,
    height: 600,
  });
  expect(outputSize(photo, { ...box, height: 300 }).width).toBe(400);
});

test("fits inside, fills, and only enlarges when asked", () => {
  const passport = { ...box, width: 413, height: 531 };
  expect(outputSize(photo, passport)).toEqual({ width: 413, height: 310 });
  expect(outputSize(photo, { ...passport, fit: "fill" })).toEqual({
    width: 413,
    height: 531,
  });
  expect(outputSize(photo, { ...box, width: 3200 })).toEqual(photo);
  expect(outputSize(photo, { ...box, width: 3200, enlarge: true })).toEqual({
    width: 3200,
    height: 2400,
  });
});

test("letting go where the frame already is changes nothing", () => {
  for (const to of [
    { width: 160, height: 120 },
    { width: 900, height: 200 },
    { width: 3200, height: 2400 },
  ]) {
    const { original, width, height } = drawnSize(photo, to);
    expect(
      draggedSize(
        photo,
        { width: width / original, height: height / original },
        { locked: false, enlarge: true },
      ),
    ).toEqual(to);
  }
});
