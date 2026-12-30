import { type Drawing, newShape, penShape, type Shape } from "$/lib/draw";
import {
  Circle,
  Diamond,
  Eraser,
  Heading,
  Hexagon,
  Highlighter,
  type LucideIcon,
  Minus,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Square,
  Star,
  StickyNote,
  Triangle,
  Type,
} from "lucide-react";

import { type Tool, useDraw } from "../store/state";
import type { Point } from "./camera";

export type ToolItem = {
  tool: Tool;
  label: string;
  key?: string;
  icon: LucideIcon;
};
export const TOOLS = {
  select: { tool: "select", label: "Select", key: "v", icon: MousePointer2 },
  pen: { tool: "pen", label: "Pen", key: "p", icon: Pencil },
  marker: { tool: "marker", label: "Marker", key: "m", icon: Highlighter },
  eraser: { tool: "eraser", label: "Eraser", key: "e", icon: Eraser },
  box: { tool: "box", label: "Box", key: "r", icon: Square },
  oval: { tool: "oval", label: "Oval", key: "o", icon: Circle },
  diamond: { tool: "diamond", label: "Diamond", key: "d", icon: Diamond },
  triangle: { tool: "triangle", label: "Triangle", icon: Triangle },
  hexagon: { tool: "hexagon", label: "Hexagon", icon: Hexagon },
  star: { tool: "star", label: "Star", key: "s", icon: Star },
  line: { tool: "line", label: "Line", key: "l", icon: Minus },
  arrow: { tool: "arrow", label: "Arrow", key: "a", icon: MoveUpRight },
  text: { tool: "text", label: "Text", key: "t", icon: Type },
  heading: { tool: "heading", label: "Heading", key: "h", icon: Heading },
  sticky: { tool: "sticky", label: "Sticky note", key: "n", icon: StickyNote },
} as const satisfies Record<Tool, ToolItem>;

const ALL: ToolItem[] = Object.values(TOOLS);
export const toolFor = (key: string) => ALL.find((t) => t.key === key)?.tool;

/** The shape a tool draws; null for the tools that don't draw by dragging. */
export const drawnBy = (tool: Tool): Exclude<Shape["kind"], "text"> | null =>
  tool === "select" ||
  tool === "heading" ||
  tool === "text" ||
  tool === "eraser"
    ? null
    : tool;
/** What the style fields are about while a tool is in the hand. */
export const styledBy = (tool: Tool): Shape["kind"] | null =>
  tool === "heading" || tool === "text" ? "text" : drawnBy(tool);

/** What a tool makes when it is pressed and not dragged. */
export const PRESSED: Partial<Record<Shape["kind"], Point>> = {
  box: { x: 280, y: 180 },
  sticky: { x: 180, y: 180 },
  arrow: { x: 160, y: 0 },
  line: { x: 160, y: 0 },
};

/** The shape between where a press began and where it is now. `even`: as wide as it is high. */
export function shapeBetween(
  from: Point,
  to: Point,
  points: readonly Point[],
  even: boolean,
): Shape | null {
  const { tool, style } = useDraw.getState();
  const kind = drawnBy(tool);
  if (!kind) return null;
  // black paper and a black marker are no use: these two start out yellow
  const bright =
    (kind === "sticky" || kind === "marker") && style.color === "ink";
  const look: Partial<Shape> = { ...style, ...(bright && { color: "yellow" }) };
  if (kind === "pen" || kind === "marker")
    return penShape("draft", kind, points, look);
  let [w, h] = [Math.round(to.x - from.x), Math.round(to.y - from.y)];
  if (kind === "arrow" || kind === "line") {
    if (even) {
      // straight or at 45°
      const turn = (Math.round(Math.atan2(h, w) / (Math.PI / 4)) * Math.PI) / 4;
      const long = Math.hypot(w, h);
      [w, h] = [
        Math.round(long * Math.cos(turn)),
        Math.round(long * Math.sin(turn)),
      ];
    }
    return newShape("draft", kind, from.x, from.y, { ...look, w, h });
  }
  if (even) {
    const most = Math.max(Math.abs(w), Math.abs(h));
    [w, h] = [w < 0 ? -most : most, h < 0 ? -most : most];
  }
  return newShape(
    "draft",
    kind,
    from.x + Math.min(0, w),
    from.y + Math.min(0, h),
    { ...look, w: Math.abs(w), h: Math.abs(h) },
  );
}

/** Shapes that lie behind the blocks; lines and words lie in front. */
const BEHIND: readonly Shape["kind"][] = [
  "box",
  "oval",
  "diamond",
  "triangle",
  "hexagon",
  "star",
];
export const isBehind = (s: Shape) => BEHIND.includes(s.kind);
export const inLayers = ({ shapes }: Pick<Drawing, "shapes">) => ({
  behind: shapes.filter(isBehind),
  front: shapes.filter((s) => !isBehind(s)),
});
