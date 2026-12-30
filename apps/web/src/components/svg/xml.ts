/** A small XML reader and writer for SVG. Everything written comes from the tree, escaped again. */
export type SvgElement = {
  name: string;
  attrs: Record<string, string>;
  children: SvgNode[];
};
export type SvgNode = SvgElement | string;

export const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";
const MAX_DEPTH = 400;
const NAMED: Record<string, string> = {
  lt: "<",
  gt: ">",
  amp: "&",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};

export class SvgError extends Error {}

const mistake = (text: string, at: number) =>
  new SvgError(
    `This SVG has a mistake near line ${text.slice(0, at).split("\n").length}. Fix it there, or export it again.`,
  );

function readEntities(doctype: string) {
  const found = new Map(Object.entries(NAMED));
  for (const [, name, double, single] of doctype.matchAll(
    /<!ENTITY\s+([\w.-]+)\s+(?:"([^"]*)"|'([^']*)')\s*>/g,
  ))
    found.set(name!, (double ?? single ?? "").slice(0, 2000));
  return found;
}

function decode(text: string, entities: Map<string, string>) {
  if (!text.includes("&")) return text;
  return text.replace(
    /&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([\w.-]+));/gi,
    (all, hex?: string, digits?: string, name?: string) => {
      if (name) return entities.get(name) ?? all;
      const code = hex ? Number.parseInt(hex, 16) : Number(digits);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    },
  );
}

const TAG = /<([^\s<>/=!?"']+)/y;
const ATTRIBUTE = /\s*([^\s=<>"'/]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
const TAG_END = /\s*(\/?)>/y;

export function parseSvg(source: string): SvgElement {
  const text = source.replace(/^\ufeff/, "");
  const top: SvgElement = { name: "", attrs: {}, children: [] };
  const open = [top];
  let entities = new Map(Object.entries(NAMED));
  let at = 0;

  const skipPast = (end: string, from: number) => {
    const found = text.indexOf(end, from);
    if (found < 0) throw mistake(text, at);
    return found + end.length;
  };
  const read = (pattern: RegExp) => {
    pattern.lastIndex = at;
    const match = pattern.exec(text);
    if (match) at = pattern.lastIndex;
    return match;
  };

  while (at < text.length) {
    const parent = open.at(-1)!;
    if (text[at] !== "<") {
      const next = text.indexOf("<", at);
      const end = next < 0 ? text.length : next;
      parent.children.push(decode(text.slice(at, end), entities));
      at = end;
    } else if (text.startsWith("<!--", at)) at = skipPast("-->", at + 4);
    else if (text.startsWith("<![CDATA[", at)) {
      const end = skipPast("]]>", at + 9);
      parent.children.push(text.slice(at + 9, end - 3));
      at = end;
    } else if (text.startsWith("<!", at)) {
      const close = skipPast(">", at);
      const bracket = text.indexOf("[", at);
      const end =
        bracket > 0 && bracket < close
          ? skipPast(">", skipPast("]", bracket))
          : close;
      entities = readEntities(text.slice(at, end));
      at = end;
    } else if (text.startsWith("<?", at)) at = skipPast("?>", at);
    else if (text.startsWith("</", at)) {
      const end = skipPast(">", at);
      if (open.length < 2 || text.slice(at + 2, end - 1).trim() !== parent.name)
        throw mistake(text, at);
      open.pop();
      at = end;
    } else {
      const tag = read(TAG);
      if (!tag) throw mistake(text, at);
      const attrs: [string, string][] = [];
      for (let a = read(ATTRIBUTE); a; a = read(ATTRIBUTE))
        attrs.push([a[1]!, decode(a[2] ?? a[3] ?? "", entities)]);
      const end = read(TAG_END);
      if (!end) throw mistake(text, at);
      const element = {
        name: tag[1]!,
        attrs: Object.fromEntries(attrs),
        children: [],
      };
      parent.children.push(element);
      if (!end[1]) open.push(element);
      if (open.length > MAX_DEPTH)
        throw new SvgError("This SVG is nested too deeply to read.");
    }
  }
  const root = top.children.find((n) => typeof n !== "string") as
    SvgElement | undefined;
  if (open.length > 1) throw mistake(text, text.length);
  if (!root)
    throw new SvgError("There is no SVG in this. It should start with <svg.");
  return withNamespaces(root);
}

/** Copied out of a page, an SVG often lacks the namespaces a file needs. */
function withNamespaces(root: SvgElement): SvgElement {
  const [prefix, local] = root.name.includes(":")
    ? root.name.split(":")
    : [null, root.name];
  if (local !== "svg")
    throw new SvgError("There is no SVG in this. It should start with <svg.");
  const plain = prefix
    ? mapElements(root, (el) => ({
        ...el,
        name: el.name.replace(`${prefix}:`, ""),
      }))
    : root;
  return {
    ...plain,
    attrs: { xmlns: SVG_NS, "xmlns:xlink": XLINK_NS, ...plain.attrs },
  };
}

/** A copy of the tree with every element passed through `change`, parents first. `null` drops it. */
export function mapElements(
  root: SvgElement,
  change: (el: SvgElement) => SvgElement | null,
): SvgElement {
  const visit = (el: SvgElement): SvgElement[] => {
    const next = change(el);
    if (!next) return [];
    return [
      {
        ...next,
        children: next.children.flatMap<SvgNode>((c) =>
          typeof c === "string" ? [c] : visit(c),
        ),
      },
    ];
  };
  return visit(root)[0] ?? { ...root, children: [] };
}

export function* elements(root: SvgElement): Generator<SvgElement> {
  yield root;
  for (const child of root.children)
    if (typeof child !== "string") yield* elements(child);
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};
export const escapeXml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ESCAPES[c]!);

export const isBlank = (node: SvgNode) =>
  typeof node === "string" && !node.trim();

const usesXlink = (root: SvgElement) =>
  elements(root).some((el) =>
    Object.keys(el.attrs).some((name) => name.startsWith("xlink:")),
  );

export function writeSvg(root: SvgElement): string {
  const write = (node: SvgNode): string => {
    if (typeof node === "string") return escapeXml(node);
    const attrs = Object.entries(node.attrs)
      .map(([name, value]) => ` ${name}="${escapeXml(value)}"`)
      .join("");
    return node.children.length
      ? `<${node.name}${attrs}>${node.children.map(write).join("")}</${node.name}>`
      : `<${node.name}${attrs}/>`;
  };
  if (usesXlink(root)) return write(root);
  const { "xmlns:xlink": _unused, ...attrs } = root.attrs;
  return write({ ...root, attrs });
}
