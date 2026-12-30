import type { Drawing, WordFont } from "$/lib/draw";
import sans from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import mono from "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url";
import hand from "@fontsource-variable/shantell-sans/files/shantell-sans-latin-wght-normal.woff2?url";
import serif from "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2?url";

import { runTool } from "@/lib/api";
import { download } from "@/lib/utils";

import { loadFace } from "../look/fonts";
import { measure } from "../look/measure";
import { drawingNow } from "../store/state";
import { drawingSvg } from "./svg";

export type Format = "png" | "svg" | "pdf";
/** Phones refuse a canvas with more pixels than this. */
const MOST_PIXELS = 16_000_000;
const MOST_SIDE = 8000;

/**
 * Colours as they are on a light page, whatever this page looks like: most drawings
 * end up on paper or in a document.
 */
function lightColors() {
  const probe = document.createElement("div");
  probe.className = "draw";
  probe.dataset.theme = "light";
  probe.dataset.section = "draw";
  probe.hidden = true;
  document.body.append(probe);
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const known = new Map<string, string>();
  const paint = (css: string) => {
    let color = known.get(css);
    if (!color) {
      probe.style.color = css;
      context.fillStyle = getComputedStyle(probe).color;
      context.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
      color = `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
      known.set(css, color);
    }
    return color;
  };
  return { paint, done: () => probe.remove() };
}

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
const FILES: Record<WordFont, string> = { sans, hand, serif, mono };
/** The fonts a drawing uses. Words in one that can't be fetched fall back to a font of the system. */
async function loadFonts({ blocks, shapes }: Drawing) {
  const used = new Set<WordFont>(blocks.length > 0 ? ["sans"] : []);
  for (const s of shapes) if (s.text) used.add(s.font);
  const fonts: Partial<Record<WordFont, string>> = {};
  await Promise.all(
    [...used].map(async (font) => {
      try {
        const res = await fetch(FILES[font]);
        if (res.ok) fonts[font] = await dataUrl(await res.blob());
      } catch {
        // offline and not saved yet
      }
      // words are measured on the page, so it needs the font as well
      await loadFace(font);
    }),
  );
  return fonts;
}

async function toPng({
  svg,
  width,
  height,
}: {
  svg: string;
  width: number;
  height: number;
}) {
  const scale = Math.min(
    2,
    MOST_SIDE / Math.max(width, height),
    Math.sqrt(MOST_PIXELS / (width * height)),
  );
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob)
    throw new Error("This drawing is too big for a picture. Save it as SVG.");
  return blob;
}

/** The drawing as a file. Only a PDF needs the server. */
export async function drawingFile(format: Format, background: boolean) {
  const drawing = drawingNow();
  const { paint, done } = lightColors();
  const made = drawingSvg(drawing, {
    paint,
    measure,
    fonts: await loadFonts(drawing),
    background: background || format === "pdf",
  });
  done();
  if (!made) throw new Error("There is nothing on the page yet");
  const name =
    drawing.title.replace(/[^\p{L}\p{N} _-]+/gu, "").trim() || "drawing";
  if (format === "svg")
    return new File([made.svg], `${name}.svg`, { type: "image/svg+xml" });
  const png = new File([await toPng(made)], `${name}.png`, {
    type: "image/png",
  });
  if (format === "png") return png;
  const { file } = await runTool("/pdf/images-to-pdf", {
    files: [png],
    options: { page: "fit", margin: 0 },
  });
  return new File([file], `${name}.pdf`, { type: "application/pdf" });
}

export const saveDrawing = async (format: Format, background: boolean) =>
  download(await drawingFile(format, background));
