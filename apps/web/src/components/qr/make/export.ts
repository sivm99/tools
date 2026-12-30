import fontUrl from "@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2?url";

import { FONT } from "../draw/frames";
import { node, toMarkup } from "../draw/node";
import type { QrDrawing } from "../draw/qr-svg";

let font: Promise<string> | undefined;

/** Pictures can't use the page's fonts, so a caption brings its own. */
const getFont = () => {
  font ??= (async () => {
    const blob = await (await fetch(fontUrl)).blob();
    const reader = new FileReader();
    const { promise, resolve, reject } = Promise.withResolvers<string>();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
    return `@font-face{font-family:'${FONT}';font-weight:300 700;src:url(${await promise}) format('woff2')}`;
  })().catch(() => {
    font = undefined;
    return "";
  });
  return font;
};

/** A complete SVG file, `width` pixels wide. */
export async function toSvg(
  { root, width: units, height }: QrDrawing,
  width: number,
) {
  const children = root.children ?? [];
  const hasText = children.some(
    (child) => typeof child !== "string" && child.tag === "text",
  );
  return toMarkup(
    node(
      "svg",
      { ...root.attrs, width, height: Math.round((width * height) / units) },
      hasText ? [node("style", {}, [await getFont()]), ...children] : children,
    ),
  );
}

export async function toCanvas(
  drawing: QrDrawing,
  width: number,
  paper?: string,
) {
  const svg = new Blob([await toSvg(drawing, width)], {
    type: "image/svg+xml",
  });
  const picture = new Image();
  picture.src = URL.createObjectURL(svg);
  try {
    await picture.decode();
    const canvas = new OffscreenCanvas(
      width,
      Math.round((width * drawing.height) / drawing.width),
    );
    const context = canvas.getContext("2d")!;
    if (paper) {
      context.fillStyle = paper;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(picture.src);
  }
}

export type Format = "png" | "svg" | "webp";

export async function toFile(
  drawing: QrDrawing,
  { format, width, name }: { format: Format; width: number; name: string },
) {
  if (format === "svg")
    return new File([await toSvg(drawing, width)], `${name}.svg`, {
      type: "image/svg+xml",
    });
  const blob = await (
    await toCanvas(drawing, width)
  ).convertToBlob({ type: `image/${format}`, quality: 0.95 });
  // Safari can't write WebP and quietly gives a PNG.
  const made = blob.type.split("/")[1]!;
  return new File([blob], `${name}.${made}`, { type: blob.type });
}

/** The promise goes in as it is: Safari only allows copying straight from the tap. */
export const copyPicture = (drawing: QrDrawing, width: number) =>
  navigator.clipboard.write([
    new ClipboardItem({
      "image/png": toFile(drawing, { format: "png", width, name: "qr" }),
    }),
  ]);
