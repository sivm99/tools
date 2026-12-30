import type { Shape, WordFont } from "$/lib/draw";

/** `name` is what saved files call it; the page has the same font from draw.css. */
export const FONTS: Record<
  WordFont,
  { label: string; name: string; family: string }
> = {
  sans: {
    label: "Plain",
    name: "Inter",
    family: '"Inter Variable", Inter, system-ui, sans-serif',
  },
  hand: {
    label: "Handwriting",
    name: "Shantell Sans",
    family: '"Shantell Sans Variable", "Comic Sans MS", cursive',
  },
  serif: {
    label: "Book",
    name: "Source Serif 4",
    family: '"Source Serif 4 Variable", Georgia, serif',
  },
  mono: {
    label: "Code",
    name: "JetBrains Mono",
    family: '"JetBrains Mono Variable", ui-monospace, monospace',
  },
};

/** Fetches a font before words are measured in it. Without a connection the system's own stands in. */
export const loadFace = (font: WordFont) =>
  document.fonts.load(`500 22px ${FONTS[font].family}`).catch(() => []);

/** A box reads like a page, from its top left; the other shapes hold their words in the middle. */
export const alignOf = ({ kind, align }: Pick<Shape, "kind" | "align">) =>
  align ?? (kind === "text" || kind === "box" ? "left" : "middle");
