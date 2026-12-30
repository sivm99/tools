import { mix } from "../color";
import { SVG_NS } from "../xml";
import { type Point } from "./curve";

export const SHAPE_KINDS = [
  "blob",
  "waves",
  "topo",
  "dots",
  "grid",
  "mesh",
] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

export type ShapeSettings = {
  kind: ShapeKind;
  seed: number;
  /** 3 to 12: points, bumps, columns. */
  complexity: number;
  /** 0 to 100. */
  contrast: number;
  /** 1 to 8. */
  layers: number;
  from: string;
  to: string;
  solid: boolean;
  paper: string;
  size: string;
  /** Blob corners someone moved, see `readPoints`. */
  points: string;
};

/** Either filled or a line; never both. */
export type Mark = { d: string; color: string; line?: number };
export type Scene = {
  width: number;
  height: number;
  paper: string | null;
  marks: Mark[];
  handles?: readonly Point[];
};
export type Draw = (
  settings: ShapeSettings,
  size: Box,
  phase: number,
) => Omit<Scene, "paper" | "width" | "height">;
export type Box = { width: number; height: number };

export function readSize(size: string): Box {
  const [width, height] = size.split("x").map(Number);
  return { width: width || 1080, height: height || 1080 };
}

/** Step `i` of `count` on the way from the first colour to the second. */
export const ramp = ({ from, to }: ShapeSettings, i: number, count: number) =>
  `#${mix(from.slice(1), to.slice(1), count < 2 ? 0 : i / (count - 1))}`;

export const markAttrs = ({ d, color, line }: Mark): Record<string, string> =>
  line
    ? {
        d,
        fill: "none",
        stroke: color,
        "stroke-width": String(line),
        "stroke-linecap": "round",
      }
    : { d, fill: color };

const tag = (name: string, attrs: Record<string, string>, inside = "") => {
  const start = `<${name}${Object.entries(attrs)
    .map(([key, value]) => ` ${key}="${value}"`)
    .join("")}`;
  return inside ? `${start}>${inside}</${name}>` : `${start}/>`;
};

/** With more than one frame the file moves by itself, in a loop. */
export function sceneToSvg(frames: Scene[], seconds = 24) {
  const [scene] = frames;
  const { width, height, paper, marks } = scene!;
  const moving = (i: number) =>
    frames.length > 1
      ? tag("animate", {
          attributeName: "d",
          dur: `${seconds}s`,
          repeatCount: "indefinite",
          values: [...frames, scene!].map((f) => f.marks[i]!.d).join(";"),
        })
      : "";
  return tag(
    "svg",
    {
      xmlns: SVG_NS,
      width: `${width}`,
      height: `${height}`,
      viewBox: `0 0 ${width} ${height}`,
    },
    (paper
      ? tag("path", { fill: paper, d: `M0 0h${width}v${height}H0z` })
      : "") +
      marks
        .filter((m) => m.d)
        .map((m, i) => tag("path", markAttrs(m), moving(i)))
        .join(""),
  );
}
