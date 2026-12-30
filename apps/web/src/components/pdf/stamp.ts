import type { PdfOptions } from "$/lib/tools/pdf";

import type { PdfPage } from "@/lib/pdf-preview";

/** Helvetica's height of capitals, as in the engine. */
const CAP_HEIGHT = 0.718;
const FONT = "Helvetica, Arial, 'Liberation Sans', sans-serif";
const MAX_TILES = 1500;

/** The signs a PDF's built-in Helvetica has. */
const DRAWABLE = /^[ -~\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;
export const canDraw = (text: string) => DRAWABLE.test(text);

let measure: OffscreenCanvasRenderingContext2D | null = null;

function textWidth(text: string, size: number) {
  measure ??= new OffscreenCanvas(1, 1).getContext("2d");
  if (!measure) return text.length * size * 0.55;
  measure.font = `100px ${FONT}`;
  measure.fontKerning = "none";
  return (measure.measureText(text).width * size) / 100;
}

const escape = (text: string) =>
  text.replace(/[<>&"]/g, (sign) => `&#${sign.charCodeAt(0)};`);

const picture = ({ width, height }: PdfPage, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="${FONT}" style="font-kerning:none">${body}</svg>`,
  )}`;

/** Centres of the repeated text around the middle of the page. The same grid as in the engine. */
function tiles(size: number, width: number, page: PdfPage) {
  const reach = Math.hypot(page.width, page.height) / 2;
  const area = (width + size * 1.5) * size * 3;
  const stretch = Math.max(1, Math.sqrt((4 * reach ** 2) / area / MAX_TILES));
  const across = (width + size * 1.5) * stretch;
  const down = size * 3 * stretch;
  const columns = Math.ceil(reach / across) + 1;
  const rows = Math.ceil(reach / down);
  const spots: [number, number][] = [];
  for (let row = -rows; row <= rows; row++)
    for (let column = -columns; column <= columns; column++) {
      const x = column * across + (row % 2 === 0 ? 0 : across / 2);
      const y = row * down;
      if (Math.hypot(x, y) < reach + width / 2 + size) spots.push([x, -y]);
    }
  return spots;
}

/** What the watermark will look like on a page of this size. */
export function watermarkPicture(
  { text, size, opacity, angle, color, layout }: PdfOptions<"watermark">,
  page: PdfPage,
) {
  const line = text.trim();
  const width = textWidth(line, size);
  const spots: [number, number][] =
    layout === "center" ? [[0, 0]] : tiles(size, width, page);
  const words = spots
    .map(
      ([x, y]) =>
        `<text x="${(x - width / 2).toFixed(1)}" y="${(y + (size * CAP_HEIGHT) / 2).toFixed(1)}">${escape(line)}</text>`,
    )
    .join("");
  return picture(
    page,
    `<g transform="translate(${page.width / 2} ${page.height / 2}) rotate(${angle})" fill="${color}" fill-opacity="${opacity / 100}" font-size="${size}">${words}</g>`,
  );
}

export function numberLabel(
  format: PdfOptions<"page-numbers">["format"],
  number: number,
  last: number,
) {
  if (format === "page-n") return `Page ${number}`;
  return format === "n" ? `${number}` : `${number} of ${last}`;
}

/** A page number where the engine will put it. */
export function numberPicture(
  { position, size, margin, color }: PdfOptions<"page-numbers">,
  label: string,
  page: PdfPage,
) {
  const y =
    position[0] === "t" ? margin + size * CAP_HEIGHT : page.height - margin;
  const x = { l: margin, c: page.width / 2, r: page.width - margin }[
    position[1] as "l" | "c" | "r"
  ];
  const anchor = { l: "start", c: "middle", r: "end" }[
    position[1] as "l" | "c" | "r"
  ];
  return picture(
    page,
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${escape(label)}</text>`,
  );
}
