import {
  BLOCK,
  type Block,
  blockLines,
  blockTitle,
  type Drawing,
  drawingArea,
  hasInside,
  layoutDrawing,
  type Shape,
  type WordFont,
} from "$/lib/draw";

import { treeLook } from "../canvas/spots";
import { inLayers } from "../canvas/tools";
import {
  blockPaint,
  colorOf,
  initials,
  onBadge,
  onColor,
  wordsOf,
} from "../look/colors";
import { connector } from "../look/connector";
import { alignOf, FONTS } from "../look/fonts";
import { wrap } from "../look/measure";
import {
  dashes,
  fillOf,
  inkWidth,
  MARKER,
  shapePath,
  textSize,
  textWeight,
  wholeHead,
} from "../look/outline";

/** What a page knows and a plain function doesn't. */
export type Tools = {
  /** A colour of the page as #rrggbb. */
  paint(css: string): string;
  measure(text: string, size: number, weight: number, font?: WordFont): number;
  /** The fonts themselves, as data URLs, so the words look the same everywhere. */
  fonts: Partial<Record<WordFont, string>>;
  background: boolean;
};
const EDGE = 40;

const escape = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

type Line = {
  x: number;
  y: number;
  size: number;
  weight: number;
  fill: string;
  middle?: boolean;
  end?: boolean;
  font?: WordFont;
};
/** With single quotes, so it fits in an attribute. */
const familyOf = (font: WordFont) =>
  `'${FONTS[font].name}', ${FONTS[font].family.split(", ").at(-1)}`;
/** `y` is the middle of the line. */
const line = (
  text: string,
  { x, y, size, weight, fill, middle, end, font }: Line,
) =>
  text === ""
    ? ""
    : `<text x="${round(x)}" y="${round(y + size * 0.36)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${font && font !== "sans" ? ` font-family="${familyOf(font)}"` : ""}${middle ? ' text-anchor="middle"' : end ? ' text-anchor="end"' : ""} xml:space="preserve">${escape(text)}</text>`;
const round = (n: number) => Math.round(n * 100) / 100;

/** At most so many lines, the last one ending in … when there was more. */
function clamp(lines: string[], most: number) {
  if (lines.length <= most) return lines;
  return [...lines.slice(0, most - 1), `${lines[most - 1]!.slice(0, -1)}…`];
}

/** One line that ends in … where the room does. */
function cut(text: string, room: number, widthOf: (text: string) => number) {
  if (widthOf(text) <= room) return text;
  let end = text.length;
  while (end > 1 && widthOf(`${text.slice(0, end)}…`) > room) end--;
  return `${text.slice(0, end)}…`;
}

function drawBlock(b: Block, x: number, y: number, h: number, t: Tools) {
  const { fill, edge, badge } = blockPaint(b);
  const left = x - BLOCK.width / 2;
  const person = b.kind === "person";
  const fg = t.paint("var(--fg)");
  const muted = t.paint("var(--muted)");
  const out = [
    `<rect x="${left}" y="${y}" width="${BLOCK.width}" height="${h}" rx="14" fill="${t.paint(fill)}" stroke="${t.paint(edge)}" stroke-width="1.5"/>`,
  ];
  const textAt = person ? left + 62 : b.kind === "note" ? left + 15 : x;
  const middle = b.kind === "block";
  const room = person ? 124 : 170;
  const hasRole = person && b.role !== "";
  const nameWidth = (text: string) => t.measure(text, 15, 600);
  const names = hasRole
    ? [cut(blockTitle(b), room, nameWidth)]
    : clamp(wrap(blockTitle(b), room, nameWidth), 2);
  const rows = names.length * 20 + (hasRole ? 18 : 0);
  let at = y + 34 - rows / 2 + 10;
  if (person) {
    out.push(
      `<circle cx="${left + 33}" cy="${y + 34}" r="20" fill="${t.paint(badge)}"/>`,
      line(initials(b.label) || "?", {
        x: left + 33,
        y: y + 34,
        size: 14,
        weight: 600,
        fill: t.paint(onBadge(b)),
        middle: true,
      }),
    );
  }
  for (const name of names) {
    out.push(
      line(name, {
        x: textAt,
        y: at,
        size: 15,
        weight: 600,
        fill: b.label ? fg : muted,
        middle,
      }),
    );
    at += 20;
  }
  if (hasRole) {
    const role = cut(b.role, room, (text) => t.measure(text, 13, 400));
    out.push(
      line(role, { x: textAt, y: at - 1, size: 13, weight: 400, fill: muted }),
    );
  }
  let row = y + 72;
  const details = blockLines(b);
  if (details.length > 0)
    out.push(
      `<path d="M${left + 15} ${y + 67}h${BLOCK.width - 30}" stroke="${t.paint(edge)}" stroke-opacity="0.45"/>`,
    );
  for (const { text, rows: most } of details) {
    const lines = wrap(text, 170, (s) => t.measure(s, 13, 400));
    clamp(lines, most).forEach((words, i) => {
      out.push(
        line(words, {
          x: left + 15,
          y: row + i * BLOCK.line + 9,
          size: 13,
          weight: 400,
          fill: muted,
        }),
      );
    });
    row += most * BLOCK.line;
  }
  return out.join("");
}

/** How far down the words of a shape reach: more of them than fit run out below it. */
function wordsEnd(s: Shape, t: Tools) {
  if (!s.text || !hasInside(s.kind)) return s.y + s.h;
  const size = textSize(s.size);
  const high = wordLines(s, t).length * size * 1.25;
  return s.kind === "box" ? s.y + 12 + high : s.y + (s.h + high) / 2;
}
function wordLines(s: Shape, t: Tools) {
  if (!hasInside(s.kind)) return s.text.split("\n");
  const room = s.w - (s.kind === "box" ? 32 : 16);
  return wrap(s.text, room, (text) =>
    t.measure(text, textSize(s.size), textWeight(s), s.font),
  );
}

function drawWords(s: Shape, t: Tools) {
  if (!s.text) return "";
  const size = textSize(s.size);
  const weight = textWeight(s);
  const high = size * 1.25;
  const inside = hasInside(s.kind);
  const solid = inside && (s.fill === "solid" || s.kind === "sticky");
  const fill = t.paint(solid ? onColor(s.color) : wordsOf(s.color));
  const lines = wordLines(s, t);
  const align = alignOf(s);
  const edge = s.kind === "box" ? 16 : inside ? 8 : 0;
  const x = {
    left: s.x + edge,
    middle: s.x + s.w / 2,
    right: s.x + s.w - edge,
  }[align];
  const top =
    s.kind === "box"
      ? s.y + 12
      : inside
        ? s.y + s.h / 2 - (lines.length * high) / 2
        : s.y;
  return lines
    .map((text, i) =>
      line(text, {
        x,
        y: top + high * (i + 0.5),
        size,
        weight,
        fill,
        middle: align === "middle",
        end: align === "right",
        font: s.font,
      }),
    )
    .join("");
}

function drawShape(s: Shape, t: Tools) {
  if (s.kind === "text") return drawWords(s, t);
  const fill = fillOf(s);
  const dash = dashes(s);
  const head = wholeHead(s);
  const pen = `stroke="${t.paint(colorOf(s.color))}" stroke-width="${inkWidth(s)}" stroke-linecap="round" stroke-linejoin="round"`;
  const out = [
    `<path d="${shapePath(s)}" fill="${fill === "none" ? "none" : t.paint(fill)}" ${pen}${dash ? ` stroke-dasharray="${dash}"` : ""}/>`,
    head ? `<path d="${head}" fill="none" ${pen}/>` : "",
  ].join("");
  return `<g transform="translate(${s.x} ${s.y})"${s.kind === "marker" ? ` opacity="${MARKER}"` : ""}>${out}</g>${drawWords(s, t)}`;
}

/** The whole drawing as one SVG that needs nothing else; null when the page is empty. */
export function drawingSvg(d: Drawing, t: Tools) {
  const spots = layoutDrawing(d.blocks);
  const area = drawingArea(d, spots);
  if (!area) return null;
  const width = Math.ceil(area.x1 - area.x0 + EDGE * 2);
  const end = Math.max(area.y1, ...d.shapes.map((s) => wordsEnd(s, t)));
  const height = Math.ceil(end - area.y0 + EDGE * 2);
  const { behind, front } = inLayers(d);
  const lines = d.blocks.flatMap((b) => {
    const up = b.parent && spots.get(b.parent);
    if (!up) return [];
    const to = spots.get(b.id)!;
    return `<path d="${connector({ ...up, size: 1 }, { ...to, size: 1 }, treeLook(d.blocks, b.id))}"/>`;
  });
  const blocks = d.blocks.map((b) => {
    const { x, y, h } = spots.get(b.id)!;
    return drawBlock(b, x, y, h, t);
  });
  const faces = Object.entries(t.fonts).map(
    ([font, url]) =>
      `@font-face{font-family:"${FONTS[font as WordFont].name}";src:url(${url}) format("woff2");font-weight:100 900}`,
  );
  const font = faces.length > 0 ? `<style>${faces.join("")}</style>` : "";
  const paper = t.background
    ? `<rect x="${area.x0 - EDGE}" y="${area.y0 - EDGE}" width="${width}" height="${height}" fill="#ffffff"/>`
    : "";
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${area.x0 - EDGE} ${area.y0 - EDGE} ${width} ${height}" font-family="Inter, system-ui, sans-serif">`,
    d.title && `<title>${escape(d.title)}</title>`,
    font,
    paper,
    ...behind.map((s) => drawShape(s, t)),
    lines.length > 0 &&
      `<g fill="none" stroke="${t.paint("var(--branch)")}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${lines.join("")}</g>`,
    ...blocks,
    ...front.map((s) => drawShape(s, t)),
    "</svg>",
  ];
  return { svg: svg.filter(Boolean).join(""), width, height };
}
