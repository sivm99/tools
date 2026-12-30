import { expect, test } from "bun:test";

import { palette, type Rgb, write } from "./palette-math";

const paint = (...parts: [Rgb, number][]) =>
  new Uint8ClampedArray(
    parts.flatMap(([rgb, n]) =>
      Array.from({ length: n }, () => [...rgb, 255]).flat(),
    ),
  );

test("finds the colours, most common first, small ones too", () => {
  const found = palette(
    paint([[250, 250, 250], 600], [[20, 40, 90], 380], [[230, 40, 40], 20]),
    3,
  );
  expect(found.map((s) => write(s.rgb, "hex"))).toEqual([
    "#fafafa",
    "#14285a",
    "#e62828",
  ]);
  expect(found[0]!.share).toBeCloseTo(0.6);
});

test("never invents colours, and skips clear pixels", () => {
  expect(palette(paint([[1, 2, 3], 9]), 6)).toHaveLength(1);
  expect(palette(new Uint8ClampedArray(400), 6)).toEqual([]);
});

test("writes CSS colours", () => {
  expect(write([255, 0, 0], "oklch")).toBe("oklch(62.8% 0.258 29.2)");
  expect(write([255, 255, 255], "oklch")).toBe("oklch(100.0% 0.000 0.0)");
  expect(write([1, 2, 3], "rgb")).toBe("rgb(1 2 3)");
});
