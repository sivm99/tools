import { describe, expect, test } from "bun:test";

import { parseSvg } from "../xml";
import { readPoints, writePoints } from "./blob";
import { draw, shapeSvg } from "./draw";
import { loopingNoise, randomFrom } from "./random";
import { SHAPE_KINDS, type ShapeSettings } from "./scene";
import { contour } from "./topo";

const settings: ShapeSettings = {
  kind: "blob",
  seed: 7,
  complexity: 6,
  contrast: 50,
  layers: 4,
  from: "#6a42d6",
  to: "#ff7d5c",
  solid: true,
  paper: "#0b0f14",
  size: "1080x1080",
  points: "",
};

describe.each([...SHAPE_KINDS])("%s", (kind) => {
  test("the same settings give the same small, valid drawing", () => {
    for (const [complexity, layers, contrast] of [
      [3, 1, 0],
      [6, 4, 50],
      [12, 8, 100],
    ] as const)
      for (const size of ["1080x1080", "1920x1080", "1080x1920"]) {
        const all = { ...settings, kind, complexity, layers, contrast, size };
        const svg = shapeSvg(all);
        expect(svg).toBe(shapeSvg({ ...all }));
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
        expect(svg.length).toBeLessThan(90_000);
        expect(parseSvg(svg).children.length).toBeGreaterThan(1);
      }
  });
  test("another seed is another drawing, and the loop closes", () => {
    expect(shapeSvg({ ...settings, kind, seed: 8 })).not.toBe(
      shapeSvg({ ...settings, kind }),
    );
    const [start, end] = [
      draw({ ...settings, kind }),
      draw({ ...settings, kind }, 1),
    ];
    expect(end.marks.map((m) => m.d.length)).toEqual(
      start.marks.map((m) => m.d.length),
    );
  });
});

test("a moving file has frames that match", () => {
  const values = /values="([^"]+)"/
    .exec(shapeSvg(settings, true))![1]!
    .split(";");
  expect(values).toHaveLength(7);
  expect(values[0]).toBe(values[6]!);
  expect(new Set(values.map((d) => d.replace(/[^a-z]/gi, ""))).size).toBe(1);
});

test("moved corners survive the address bar", () => {
  const box = { width: 1000, height: 500 };
  const points = [
    [100, 50],
    [900, 250],
    [400, 500],
  ] as const;
  const text = writePoints(points, box);
  expect(text).toBe("100-100.900-500.400-1000");
  expect(readPoints(text, 3, box)).toEqual(points.map((p) => [...p]));
  expect([
    readPoints(text, 4, box),
    readPoints("", 1, box),
    readPoints("1-2.x-3", 2, box),
  ]).toEqual([null, null, null]);
});

test("randomness is repeatable, even and bounded", () => {
  const random = randomFrom(1);
  const many = Array.from({ length: 5000 }, random);
  expect(many[0]).toBe(randomFrom(1)());
  expect(many.reduce((a, b) => a + b) / 5000).toBeCloseTo(0.5, 1);
  const noise = loopingNoise(3, 0.3);
  for (let i = 0; i < 500; i++)
    expect(Math.abs(noise(i * 0.37, i * 0.11))).toBeLessThan(1.8);
});

test("a round hill has one closed height line", () => {
  const at = (x: number, y: number) => 5 - Math.hypot(x - 10, y - 10);
  const lines = contour({ columns: 20, rows: 20, step: 1, at }, 0);
  expect(lines).toHaveLength(1);
  for (const [x, y] of lines[0]!)
    expect(Math.hypot(x + 0.5 - 10, y + 0.5 - 10)).toBeCloseTo(5, 0);
});
