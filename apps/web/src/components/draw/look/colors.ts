import type { Block, DrawColor } from "$/lib/draw";

export const colorOf = (c: DrawColor) => `var(--ink-${c})`;
export const tintOf = (c: DrawColor) =>
  `color-mix(in oklab, ${colorOf(c)} 18%, var(--surface))`;
/** Yellow words on a light page need a darker yellow. */
export const wordsOf = (c: DrawColor) =>
  c === "yellow" ? "var(--ink-yellow-words)" : colorOf(c);
/** Words on a solid colour. */
export const onColor = (c: DrawColor) =>
  c === "yellow"
    ? "#0b1118"
    : c === "ink" || c === "grey"
      ? "var(--bg)"
      : "var(--ink-on)";

export type BlockPaint = { fill: string; edge: string; badge: string };

/** The block at the top of a tree stands out; a note is quieter than the rest. */
export function blockPaint(b: Block): BlockPaint {
  if (b.color)
    return {
      fill: tintOf(b.color),
      edge: colorOf(b.color),
      badge: colorOf(b.color),
    };
  if (b.kind === "note")
    return {
      fill: "var(--surface-2)",
      edge: "var(--line)",
      badge: "var(--muted)",
    };
  return b.parent === null
    ? {
        fill: "var(--accent-soft)",
        edge: "var(--accent)",
        badge: "var(--accent)",
      }
    : {
        fill: "var(--surface)",
        edge: "var(--block-edge)",
        badge: "var(--accent)",
      };
}
export const onBadge = (b: Block) =>
  b.color ? onColor(b.color) : "var(--accent-ink)";

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();
