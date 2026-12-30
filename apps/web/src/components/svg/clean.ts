import { mapElements, SVG_NS, type SvgElement } from "./xml";

const ALLOWED = new Set(
  `svg g defs symbol use title desc switch a view style path rect circle ellipse line polyline polygon
  text tspan textPath image marker mask clipPath pattern linearGradient radialGradient stop filter
  feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting
  feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur
  feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile
  feTurbulence animate animateMotion animateTransform mpath set`.split(/\s+/),
);

const EMBEDDED =
  /^data:(?:image\/(?:png|jpe?g|gif|webp|avif)|font\/[\w-]+)[;,]/i;
const isInside = (url: string) => {
  const target = url
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
  return target.startsWith("#") || EMBEDDED.test(target);
};

/** `\\75 rl(` is `url(` to a browser. Only what a name can hold comes back; the rest goes. */
const unescapeCss = (css: string) =>
  css.replace(
    /\\(?:([0-9a-f]{1,6})\s?|([\s\S])|$)/gi,
    (_, hex?: string, char?: string) => {
      const plain = hex
        ? String.fromCodePoint(Number.parseInt(hex, 16) % 0x11_0000)
        : (char ?? "");
      return /[\w-]/.test(plain) ? plain : "";
    },
  );

/** Takes out whatever could load something: imports, and url() to anywhere outside the file. */
export function cleanCss(css: string) {
  return unescapeCss(css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, " "))
    .replace(/@import[^;]*(?:;|$)/gi, " ")
    .replace(
      /(?:image-set|\bsrc|\bimage|cross-fade|expression)\s*\([^;}]*/gi,
      "none",
    )
    .replace(
      /url\(\s*("[^"]*"|'[^']*'|[^)]*)\s*(?:\)|$)/gi,
      (all, url: string) => (isInside(url) ? all : "none"),
    );
}

function cleanAttrs(el: SvgElement, isRoot: boolean) {
  return Object.entries(el.attrs).flatMap(
    ([name, value]): [string, string][] => {
      const [prefix, local] = name.includes(":") ? name.split(":") : ["", name];
      if (name.startsWith("xmlns")) return [];
      if (!/^[a-z][\w.-]*$/i.test(local!) || /^(?:on|v-)/i.test(local!))
        return [];
      if (prefix && prefix !== "xlink" && prefix !== "xml") return [];
      if (/^(?:href|src)$/i.test(local!))
        return isInside(value) ? [[name, value]] : [];
      if (
        /^(?:base|ping|target|download)$/i.test(local!) &&
        (isRoot || prefix || el.name === "a")
      )
        return [];
      if (name === "style" || /url\s*\(|\\/i.test(value))
        return [[name, cleanCss(value)]];
      return [[name, value]];
    },
  );
}

const aimsAtCode = ({ attrs }: SvgElement) =>
  /^(?:on|(?:\w+:)?href$)/i.test((attrs.attributeName ?? "").trim());

/** Without scripts, event handlers, embedded pages, links out and what editors left behind. */
export function cleanSvg(root: SvgElement): SvgElement {
  const cleaned = mapElements(root, (el) => {
    if (!ALLOWED.has(el.name) || aimsAtCode(el)) return null;
    return {
      name: el.name,
      attrs: Object.fromEntries(cleanAttrs(el, el === root)),
      children:
        el.name === "style"
          ? [
              cleanCss(
                el.children.filter((c) => typeof c === "string").join(""),
              ),
            ]
          : el.children,
    };
  });
  return {
    ...cleaned,
    attrs: {
      xmlns: SVG_NS,
      "xmlns:xlink": "http://www.w3.org/1999/xlink",
      ...cleaned.attrs,
    },
  };
}
