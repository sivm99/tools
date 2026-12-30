export type Attrs = Record<string, string | number | undefined>;
/** A piece of SVG as data, so the screen and the saved file are drawn from the same thing. */
export type SvgNode = {
  tag: string;
  attrs: Attrs;
  children?: (SvgNode | string)[];
};

export const node = (
  tag: string,
  attrs: Attrs,
  children?: (SvgNode | string)[],
): SvgNode => ({ tag, attrs, children });

/** Short numbers: a big code has thousands of them. */
export const num = (value: number) => Number(value.toFixed(3));

const CAMEL = new Set([
  "viewBox",
  "gradientUnits",
  "preserveAspectRatio",
  "clipPathUnits",
]);
const attrName = (name: string) =>
  CAMEL.has(name) ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};
const safe = (value: string | number) =>
  String(value).replace(/[&<>"]/g, (c) => ENTITIES[c]!);

export function toMarkup(item: SvgNode | string): string {
  if (typeof item === "string") return safe(item);
  const attrs = Object.entries(item.attrs)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` ${attrName(name)}="${safe(value!)}"`)
    .join("");
  const inside = item.children?.map(toMarkup).join("");
  return inside
    ? `<${item.tag}${attrs}>${inside}</${item.tag}>`
    : `<${item.tag}${attrs}/>`;
}
