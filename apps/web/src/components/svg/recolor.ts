import { type Color, parseColor, shiftHue, tint } from "./color";
import { elements, mapElements, type SvgElement } from "./xml";

/** Six hex digits, or "current" for currentColor. */
export type ColorKey = string;
export type Swatch = { key: ColorKey; uses: number };

const PAINTS = "fill|stroke|stop-color|flood-color|lighting-color|color";
const PAINT = new RegExp(`^(?:${PAINTS})$`);
const DECLARATION = new RegExp(
  `((?:^|[;{\\s])(?:${PAINTS}|--[\\w-]+)\\s*:)([^;}]*)`,
  "gi",
);
const TOKEN =
  /url\([^)]*\)|#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^)]*\)|[a-z][\w-]*/gi;
const SHAPES = /^(?:path|rect|circle|ellipse|polygon|polyline|text)$/;
const BLACK = "000000";

type Change = (key: ColorKey, color: Color | null) => string | null;

const inValue = (value: string, change: Change) =>
  value.replace(TOKEN, (token) => {
    if (/^currentcolor$/i.test(token)) return change("current", null) ?? token;
    const color = parseColor(token);
    return (color && change(color.hex, color)) ?? token;
  });

const inCss = (css: string, change: Change) =>
  css.replace(
    DECLARATION,
    (_, head: string, value: string) => head + inValue(value, change),
  );

const hasFill = ({ attrs }: SvgElement) =>
  "fill" in attrs || /(?:^|[;\s])fill\s*:/.test(attrs.style ?? "");

/** Shapes nobody gave a fill are black. Painting the root reaches exactly those. */
function countUnpainted(root: SvgElement) {
  const css = [...elements(root)]
    .filter((el) => el.name === "style")
    .flatMap((el) => el.children)
    .join("");
  const styled = new Set(
    [...css.matchAll(/([^{}]*)\{([^}]*)\}/g)]
      .filter(([, , body]) => /(?:^|[;\s])fill\s*:/.test(body!))
      .flatMap(([, selector]) => selector!.match(/[.#]?[\w-]+/g) ?? []),
  );
  const isStyled = ({ name, attrs }: SvgElement) =>
    styled.has(name) ||
    styled.has(`#${attrs.id}`) ||
    (attrs.class ?? "").split(/\s+/).some((c) => styled.has(`.${c}`));
  const count = (el: SvgElement): number => {
    if (hasFill(el) || isStyled(el) || /^(?:mask|clipPath)$/.test(el.name))
      return 0;
    const own = SHAPES.test(el.name) ? 1 : 0;
    return el.children.reduce<number>(
      (sum, child) => sum + (typeof child === "string" ? 0 : count(child)),
      own,
    );
  };
  return count(root);
}

/** Passes every colour in the drawing through `change`; `null` leaves one as it is. */
export function mapColors(root: SvgElement, change: Change): SvgElement {
  const unpainted = countUnpainted(root) > 0;
  const painted = mapElements(root, (el) => {
    const animatesPaint = PAINT.test(el.attrs.attributeName ?? "");
    const attrs = Object.entries(el.attrs).map(([name, value]) => {
      if (name === "style") return [name, inCss(value, change)];
      const isPaint =
        PAINT.test(name) ||
        (animatesPaint && /^(?:from|to|by|values)$/.test(name));
      return [name, isPaint ? inValue(value, change) : value];
    });
    return {
      ...el,
      attrs: Object.fromEntries(attrs),
      children:
        el.name === "style"
          ? el.children.map((c) =>
              typeof c === "string" ? inCss(c, change) : c,
            )
          : el.children,
    };
  });
  const base = unpainted ? change(BLACK, { hex: BLACK, alpha: "" }) : null;
  return base
    ? { ...painted, attrs: { ...painted.attrs, fill: base } }
    : painted;
}

/** Every colour, the most used first. */
export function findColors(root: SvgElement): Swatch[] {
  const uses = new Map<ColorKey, number>();
  const add = (key: ColorKey, n = 1) => uses.set(key, (uses.get(key) ?? 0) + n);
  mapColors(root, (key) => {
    add(key);
    return null;
  });
  const unpainted = countUnpainted(root);
  if (unpainted) add(BLACK, unpainted - 1);
  return [...uses]
    .map(([key, n]) => ({ key, uses: n }))
    .sort((a, b) => b.uses - a.uses);
}

/** `ff0000-00aaff.current-112233` in the address bar. */
export const readSwaps = (text: string) =>
  new Map(
    text
      .split(".")
      .map((pair) => pair.split("-"))
      .filter(
        ([from, to]) =>
          /^(?:[0-9a-f]{6}|current)$/.test(from ?? "") &&
          /^[0-9a-f]{6}$/.test(to ?? ""),
      ) as [ColorKey, string][],
  );

export const writeSwaps = (swaps: Map<ColorKey, string>) =>
  [...swaps]
    .filter(([from, to]) => from !== to)
    .map((pair) => pair.join("-"))
    .join(".");

export type Recolor = {
  swaps: string;
  hue: number;
  mono: boolean;
  tone: string;
};

/** What a colour becomes: its own swap first, then one hue for all, then the hue shift. */
export function recolorer({ swaps, hue, mono, tone }: Recolor) {
  const chosen = readSwaps(swaps);
  return (key: ColorKey) => {
    const own = chosen.get(key);
    if (own || key === "current") return own ?? null;
    if (mono) return tint(key, tone.slice(1));
    return hue ? shiftHue(key, hue) : null;
  };
}

export function recolor(root: SvgElement, options: Recolor) {
  const next = recolorer(options);
  return mapColors(root, (key, color) => {
    const hex = next(key);
    return hex && `#${hex}${color?.alpha ?? ""}`;
  });
}
