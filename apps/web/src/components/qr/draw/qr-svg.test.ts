import { describe, expect, test } from "bun:test";

import jsQR from "jsqr";

import { sampleOf } from "../content/encode";
import { TYPES } from "../content/schema";
import { buildMatrix } from "./matrix";
import { modulePath } from "./modules";
import { toMarkup } from "./node";
import { drawQr, type QrJob } from "./qr-svg";
import { flatten, rasterise } from "./raster.test-util";
import {
  BALLS,
  EYES,
  FRAMES,
  MODULES,
  plainStyle,
  PRESETS,
  presetValues,
  type QrStyle,
} from "./style";

const job = (text: string, style: Partial<QrStyle> = {}): QrJob => ({
  text,
  type: "website",
  style: { ...plainStyle, ...style },
  caption: "Scan <me> & go",
  picture: null,
  id: "t",
});

/** Two distances, as a phone gets many frames; jsQR has blind spots at single sizes. */
function scan(item: QrJob) {
  for (const pixelsPerModule of [5, 7]) {
    const { pixels, width, height } = rasterise(drawQr(item)!, pixelsPerModule);
    const found = jsQR(pixels, width, height, {
      inversionAttempts: "dontInvert",
    });
    if (found) return found.data;
  }
  return null;
}

const LINK = "https://tools.hishivam.com/qr/create?type=website&x=नमस्ते";
const LONG = "Lorem ipsum dolor sit amet, ".repeat(8);

describe("drawn, looked at, read back", () => {
  for (const type of TYPES)
    test(type, () => expect(scan(job(sampleOf(type)))).toBe(sampleOf(type)));

  for (const modules of MODULES)
    test(`modules: ${modules}`, () => {
      expect(scan(job("Hi", { modules }))).toBe("Hi");
      expect(scan(job(LINK, { modules }))).toBe(LINK);
      expect(scan(job(LONG, { modules }))).toBe(LONG);
      for (const logoShape of ["square", "circle"] as const)
        for (const text of ["Hi", LINK, LONG])
          expect(
            scan(
              job(text, { modules, logo: "glyph", logoSize: 30, logoShape }),
            ),
          ).toBe(text);
    });

  // jsQR also measures an eye corner to corner, so it is unreliable when only one of the two parts is
  // round. The readers in phones aren't; those pairs were checked in Chrome with BarcodeDetector.
  const uneven = [
    "square circle",
    "circle square",
    "leaf circle",
    "square cut",
  ];
  for (const eye of EYES)
    for (const ball of BALLS.filter((b) => !uneven.includes(`${eye} ${b}`)))
      test(`eyes: ${eye} with ${ball}`, () =>
        expect(scan(job(LINK, { eye, ball }))).toBe(LINK));

  for (const frame of FRAMES)
    test(`frame: ${frame}`, () =>
      expect(scan(job(LINK, { frame }))).toBe(LINK));

  for (const { name, look } of PRESETS)
    test(`preset: ${name}`, () =>
      expect(scan(job(LINK, presetValues(look)))).toBe(LINK));
});

test("square modules cover exactly the dark ones", () => {
  const matrix = buildMatrix(LINK, plainStyle, null)!;
  const area = flatten(modulePath("square", matrix.size, matrix.on))
    .map((loop) =>
      loop.reduce((sum, [x, y], i) => {
        const [nx, ny] = loop[(i + 1) % loop.length]!;
        return sum + (x * ny - nx * y) / 2;
      }, 0),
    )
    .reduce((a, b) => a + b, 0);
  let dark = 0;
  for (let i = 0; i < matrix.size ** 2; i++)
    if (matrix.on(i % matrix.size, Math.floor(i / matrix.size))) dark++;
  expect(area).toBe(dark);
});

test("a logo raises the correction level and keeps the modules under it clear", () => {
  const matrix = buildMatrix(LINK, { ...plainStyle, logoSize: 30 }, 2)!;
  expect(matrix.ecc).toBe("H");
  const { x, y, width, height } = matrix.hole!;
  expect(width).toBeGreaterThan(height);
  for (let dy = 0; dy < height; dy++)
    for (let dx = 0; dx < width; dx++)
      expect(matrix.on(x + dx, y + dy)).toBe(false);
});

test("too much text gives no code instead of an error", () =>
  expect(drawQr(job("x".repeat(3000)))).toBeNull());

test("markup escapes what people type", () => {
  const svg = toMarkup(
    drawQr(job(LINK, { frame: "card", fill: "linear" }))!.root,
  );
  expect(svg).toContain("Scan &lt;me&gt; &amp; go");
  expect(svg).toContain('gradientUnits="userSpaceOnUse"');
  expect(svg).toContain('stop-color="#');
  expect(svg).not.toContain("NaN");
});
