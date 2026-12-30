import { expect, test } from "bun:test";

import { ico } from "./ico";

/** A 1 × 1 grey BMP turned into a PNG of any size. */
async function png(size: number) {
  const bmp = new Uint8Array(58);
  const view = new DataView(bmp.buffer);
  bmp.set([0x42, 0x4d]);
  view.setUint32(2, 58, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, 1, true);
  view.setInt32(22, 1, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  bmp.fill(0x88, 54);
  const image = new Bun.Image(bmp).resize(size, size, { fit: "fill" });
  return new Uint8Array(await image.png().bytes());
}

test("every entry points at a PNG of the size it promises", async () => {
  const sizes = [16, 32, 48, 256];
  const file = ico(
    await Promise.all(
      sizes.map(async (size) => ({ size, png: await png(size) })),
    ),
  );
  const bytes = await file.bytes();
  const view = new DataView(bytes.buffer);
  expect(view.getUint16(0, true)).toBe(0);
  expect(view.getUint16(2, true)).toBe(1);
  expect(view.getUint16(4, true)).toBe(sizes.length);
  let end = 6 + 16 * sizes.length;
  for (const [i, size] of sizes.entries()) {
    const at = 6 + 16 * i;
    expect(bytes[at]).toBe(size === 256 ? 0 : size);
    const length = view.getUint32(at + 8, true);
    const offset = view.getUint32(at + 12, true);
    expect(offset).toBe(end);
    end += length;
    const image = await new Bun.Image(
      bytes.slice(offset, offset + length),
    ).metadata();
    expect(image).toEqual({ width: size, height: size, format: "png" });
  }
  expect(end).toBe(bytes.length);
});
