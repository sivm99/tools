import type { Shape, WordFont } from "$/lib/draw";

import { FONTS } from "./fonts";
import { textSize, textWeight } from "./outline";

let context: CanvasRenderingContext2D | null = null;

/** How wide a line of words is, without putting it on the page. */
export function measure(
  text: string,
  size: number,
  weight: number,
  font: WordFont = "sans",
) {
  context ??= document.createElement("canvas").getContext("2d");
  if (!context) return text.length * size * 0.55;
  context.font = `${weight} ${size}px ${FONTS[font].family}`;
  return context.measureText(text).width;
}

/** How wide free words stand on the page. */
export const wordsWidth = (s: Shape) =>
  Math.ceil(
    Math.max(
      ...s.text
        .split("\n")
        .map((line) => measure(line, textSize(s.size), textWeight(s), s.font)),
    ),
  );

/** The lines a text takes in this width, breaking a word only when it doesn't fit by itself. */
export function wrap(
  text: string,
  width: number,
  widthOf: (text: string) => number,
): string[] {
  return text.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    let line = "";
    for (const word of paragraph.split(/(?<=\s)/)) {
      if (line && widthOf((line + word).trimEnd()) > width) {
        lines.push(line.trimEnd());
        line = "";
      }
      line += word;
      while (line.length > 1 && widthOf(line.trimEnd()) > width) {
        let fits = line.length - 1;
        while (fits > 1 && widthOf(line.slice(0, fits)) > width) fits--;
        lines.push(line.slice(0, fits));
        line = line.slice(fits);
      }
    }
    return [...lines, line.trimEnd()];
  });
}
