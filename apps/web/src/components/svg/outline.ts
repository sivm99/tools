import { elements, mapElements, type SvgElement } from "./xml";

const SHAPE = /^(?:path|rect|circle|ellipse|line|polygon|polyline)$/;
const LOOK =
  /^(?:fill|stroke|style|class|opacity|filter|mask|clip-path|mix-blend-mode)(?:-|$)/;

export const countShapes = (root: SvgElement) =>
  elements(root).reduce((n, el) => n + (SHAPE.test(el.name) ? 1 : 0), 0);

/** The same shapes as bare lines, like "outline mode" in a drawing app. */
export function outlineSvg(root: SvgElement, color: string): SvgElement {
  const bare = mapElements(root, (el) => {
    if (el.name === "style" || el.name === "image") return null;
    const attrs = Object.fromEntries(
      Object.entries(el.attrs).filter(([name]) => !LOOK.test(name)),
    );
    return {
      ...el,
      attrs: SHAPE.test(el.name)
        ? { ...attrs, "vector-effect": "non-scaling-stroke" }
        : attrs,
    };
  });
  return { ...bare, attrs: { ...bare.attrs, fill: "none", stroke: color } };
}
