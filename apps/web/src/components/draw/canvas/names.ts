import type { Shape } from "$/lib/draw";

import { isHeading } from "../look/outline";

const NAMES: Record<Shape["kind"], string> = {
  text: "Text",
  box: "Box",
  oval: "Oval",
  diamond: "Diamond",
  triangle: "Triangle",
  hexagon: "Hexagon",
  star: "Star",
  sticky: "Sticky note",
  arrow: "Arrow",
  line: "Line",
  pen: "Pen line",
  marker: "Marker line",
};
export const shapeName = (s: Shape) =>
  s.kind === "text" && isHeading(s) ? "Heading" : NAMES[s.kind];
