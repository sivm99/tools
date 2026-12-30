const HEADER = 6;
const ENTRY = 16;

/** An .ico is a small table of contents followed by PNGs. Every browser since IE 11 reads those. */
export function ico(images: { size: number; png: Uint8Array<ArrayBuffer> }[]) {
  const table = new DataView(new ArrayBuffer(HEADER + ENTRY * images.length));
  table.setUint16(2, 1, true);
  table.setUint16(4, images.length, true);
  let offset = table.byteLength;
  for (const [i, { size, png }] of images.entries()) {
    const at = HEADER + ENTRY * i;
    // One byte each for width and height, where 0 means 256.
    table.setUint8(at, size % 256);
    table.setUint8(at + 1, size % 256);
    table.setUint16(at + 4, 1, true);
    table.setUint16(at + 6, 32, true);
    table.setUint32(at + 8, png.length, true);
    table.setUint32(at + 12, offset, true);
    offset += png.length;
  }
  return new File([table, ...images.map((image) => image.png)], "favicon.ico", {
    type: "image/x-icon",
  });
}
