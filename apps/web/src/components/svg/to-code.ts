import { cleanSvg } from "./clean";
import type { CodeKind } from "./code-kinds";
import { findColors, mapColors } from "./recolor";
import { sizeOf } from "./svg-size";
import {
  elements,
  escapeXml,
  isBlank,
  mapElements,
  type SvgElement,
  type SvgNode,
  writeSvg,
} from "./xml";

export type CodeOptions = {
  as: CodeKind;
  name: string;
  current: boolean;
  safe: boolean;
  fluid: boolean;
};

export const EXTENSIONS: Record<CodeKind, string> = {
  react: "tsx",
  vue: "vue",
  html: "html",
  css: "css",
  mask: "css",
  uri: "txt",
};

const words = (name: string) =>
  name
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .split(/[^a-z\d]+/i)
    .filter(Boolean);

export function componentName(name: string) {
  const joined = words(name)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join("");
  return /^[A-Z]/.test(joined) ? joined : `Icon${joined}`;
}
const className = (name: string) =>
  words(componentName(name)).join("-").toLowerCase();

const camel = (name: string) =>
  name.replace(/[-:]([a-z])/g, (_, c: string) => c.toUpperCase());

const SPECIAL: Record<string, string> = {
  class: "className",
  "xlink:href": "href",
  tabindex: "tabIndex",
  crossorigin: "crossOrigin",
};

function jsxStyle(css: string) {
  const rules = [
    ...css.matchAll(/([\w-]+)\s*:\s*((?:\([^)]*\)|"[^"]*"|'[^']*'|[^;])+)/g),
  ];
  const pairs = rules.map(([, name, value]) => {
    const key = name!.startsWith("--") ? JSON.stringify(name) : camel(name!);
    return `${key}: ${JSON.stringify(value!.trim())}`;
  });
  const type = rules.some(([, name]) => name!.startsWith("--"))
    ? " as CSSProperties"
    : "";
  return `{{ ${pairs.join(", ")} }${type}}`;
}

const jsxAttr = ([name, value]: [string, string]) => {
  if (name === "style") return value.trim() ? `style=${jsxStyle(value)}` : "";
  if (/^(?:data|aria)-/.test(name)) return `${name}="${escapeXml(value)}"`;
  return `${SPECIAL[name] ?? camel(name)}="${escapeXml(value)}"`;
};
const htmlAttr = ([name, value]: [string, string]) =>
  `${name}="${escapeXml(value)}"`;

const jsxText = (text: string) =>
  /[{}<>&]|^\s|\s$/.test(text) ? `{${JSON.stringify(text)}}` : text;

/** One element per line, two spaces deep; text stays on its line. */
function lines(
  node: SvgNode,
  depth: number,
  attr: (pair: [string, string]) => string,
  text: (value: string) => string,
  extra = "",
): string {
  const pad = "  ".repeat(depth);
  if (typeof node === "string") return pad + text(node);
  const attrs = [...Object.entries(node.attrs).map(attr), extra]
    .filter(Boolean)
    .map((a) => ` ${a}`)
    .join("");
  const start = `${pad}<${node.name}${attrs}`;
  const isText = node.children.some((c) => typeof c === "string" && c.trim());
  if (isText) {
    const inside = node.children.map((c) => lines(c, 0, attr, text)).join("");
    return `${start}>${inside}</${node.name}>`;
  }
  const children = node.children.filter((c) => !isBlank(c));
  if (!children.length) return `${start} />`;
  const inside = children
    .map((c) => lines(c, depth + 1, attr, text))
    .join("\n");
  return `${start}>\n${inside}\n${pad}</${node.name}>`;
}

function without(root: SvgElement, ...names: string[]): SvgElement {
  const attrs = Object.fromEntries(
    Object.entries(root.attrs).filter(([name]) => !names.includes(name)),
  );
  return { ...root, attrs };
}

function toReact(root: SvgElement, name: string) {
  const jsx = lines(
    without(root, "xmlns:xlink", "xml:space", "version"),
    1,
    jsxAttr,
    jsxText,
    "{...props}",
  );
  const types = jsx.includes(" as CSSProperties")
    ? "CSSProperties, SVGProps"
    : "SVGProps";
  return `import type { ${types} } from "react";

export const ${componentName(name)} = (props: SVGProps<SVGSVGElement>) => (
${jsx}
);
`;
}

const toHtml = (root: SvgElement, depth = 0, extra = "") =>
  lines(
    without(root, "xmlns:xlink", "version"),
    depth,
    htmlAttr,
    escapeXml,
    extra,
  );

/** `{{ }}` in a drawing would run as code in a Vue template. */
const hasMustache = (root: SvgElement) =>
  elements(root).some((el) =>
    el.children.some((c) => typeof c === "string" && c.includes("{{")),
  );

/** Shorter than base64, and still readable. */
export function toDataUri(root: SvgElement) {
  const text = writeSvg(root)
    .replace(/>\s+</g, "><")
    .replace(/"([^"]*)"/g, (all, value: string) =>
      value.includes("'") ? all : `'${value.replaceAll("&quot;", "&#34;")}'`,
    )
    .replace(/\s+/g, " ")
    .trim();
  const encoded = text.replace(/[%#<>"{}|\\^`]|[^\x20-\x7e]+/g, (c) =>
    encodeURIComponent(c),
  );
  return `data:image/svg+xml,${encoded}`;
}

export function toCss(root: SvgElement, name: string) {
  const { width, height } = sizeOf(root);
  return `.${className(name)} {
  width: ${Number(width.toFixed(2))}px;
  height: ${Number(height.toFixed(2))}px;
  background: url("${toDataUri(root)}") center / contain no-repeat;
}
`;
}

function toMask(root: SvgElement, name: string) {
  const { width, height } = sizeOf(root);
  return `.${className(name)} {
  width: ${Number(width.toFixed(2))}px;
  height: ${Number(height.toFixed(2))}px;
  background: currentColor;
  mask: url("${toDataUri(root)}") center / contain no-repeat;
}
`;
}

/** The most used colour follows the text around the icon. Gradients don't count: they need two. */
function followText(root: SvgElement) {
  const flat = mapElements(root, (el) =>
    /Gradient$/.test(el.name) ? null : el,
  );
  const main = findColors(flat).find((s) => s.key !== "current")?.key;
  return mapColors(root, (key) => (key === main ? "currentColor" : null));
}

export function toCode(
  source: SvgElement,
  { as, name, current, safe, fluid }: CodeOptions,
) {
  const isMarkup = as === "react" || as === "vue" || as === "html";
  const cleaned = safe ? cleanSvg(source) : source;
  const painted = isMarkup && current ? followText(cleaned) : cleaned;
  const { width, height } = sizeOf(painted);
  const root =
    isMarkup && fluid
      ? without(
          {
            ...painted,
            attrs: { viewBox: `0 0 ${width} ${height}`, ...painted.attrs },
          },
          "width",
          "height",
        )
      : painted;
  switch (as) {
    case "react":
      return toReact(root, name);
    case "vue":
      return `<template>\n${toHtml(root, 1, hasMustache(root) ? "v-pre" : "")}\n</template>\n`;
    case "html":
      return `${toHtml(root)}\n`;
    case "css":
      return toCss(root, name);
    case "mask":
      return toMask(root, name);
    case "uri":
      return toDataUri(root);
  }
}
