import type { QrType } from "../content/schema";
import { ballPath, boxPath, eyePath } from "./eyes";
import { FRAME_DRAW } from "./frames";
import { GLYPHS } from "./glyphs";
import { buildMatrix, type Hole, type Matrix } from "./matrix";
import { modulePath } from "./modules";
import { type Attrs, node, num, type SvgNode } from "./node";
import type { QrStyle } from "./style";

/** A picture for the middle, already a data URI. */
export type LogoPicture = { href: string; ratio: number };
export type QrJob = {
  text: string;
  type: QrType;
  style: QrStyle;
  caption: string;
  picture: LogoPicture | null;
  /** Keeps gradients of several codes on one page apart. */
  id: string;
};
export type QrDrawing = {
  root: SvgNode;
  width: number;
  height: number;
  matrix: Matrix;
};

function gradient(id: string, size: number, style: QrStyle) {
  const stops = [style.fg, style.fg2].map((stopColor, offset) =>
    node("stop", { offset, stopColor }),
  );
  const half = size / 2;
  if (style.fill === "radial")
    return node(
      "radialGradient",
      {
        id,
        gradientUnits: "userSpaceOnUse",
        cx: half,
        cy: half,
        r: num(size * 0.7),
      },
      stops,
    );
  const turn = (style.angle * Math.PI) / 180;
  const reach = half * (Math.abs(Math.cos(turn)) + Math.abs(Math.sin(turn)));
  const [dx, dy] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
  return node(
    "linearGradient",
    {
      id,
      gradientUnits: "userSpaceOnUse",
      x1: num(half - dx),
      y1: num(half - dy),
      x2: num(half + dx),
      y2: num(half + dy),
    },
    stops,
  );
}

function logoNodes(
  hole: Hole,
  job: QrJob,
  ink: string,
): { defs: SvgNode[]; parts: SvgNode[] } {
  const { style, picture, type, id } = job;
  const gap = 0.45;
  const [x, y] = [hole.x + gap, hole.y + gap];
  const [width, height] = [hole.width - 2 * gap, hole.height - 2 * gap];
  const round = style.logoShape === "circle";
  const radius = round ? width / 2 : Math.min(width, height) * 0.18;
  const shape = boxPath(x, y, width, height, radius);
  if (style.logo === "picture" && picture)
    return {
      defs: [
        node("clipPath", { id: `${id}-logo` }, [node("path", { d: shape })]),
      ],
      parts: [
        node("image", {
          x: num(x),
          y: num(y),
          width: num(width),
          height: num(height),
          href: picture.href,
          preserveAspectRatio: `xMidYMid ${round ? "slice" : "meet"}`,
          clipPath: `url(#${id}-logo)`,
        }),
      ],
    };
  const scale = (width * 0.62) / 24;
  const inset = width * 0.19;
  return {
    defs: [],
    parts: [
      node("path", { d: shape, fill: ink }),
      node("path", {
        d: GLYPHS[type],
        transform: `translate(${num(x + inset)} ${num(y + inset)}) scale(${num(scale)})`,
        fill: "none",
        stroke: style.clear ? "#ffffff" : style.bg,
        strokeWidth: 2.2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      }),
    ],
  };
}

const ratioOf = ({ style, picture }: QrJob) => {
  if (style.logo === "glyph") return 1;
  return style.logo === "picture" && picture ? picture.ratio : null;
};

/** The whole code as SVG, one module being one unit. Null when the text doesn't fit in any code. */
export function drawQr(job: QrJob): QrDrawing | null {
  const { style, id } = job;
  const matrix = buildMatrix(job.text, style, ratioOf(job));
  if (!matrix) return null;
  const { size, on, hole } = matrix;
  const ink = style.fill === "solid" ? style.fg : `url(#${id}-ink)`;
  const eyes = style.ownEyes ? style.eyeColor : ink;
  const side = size + 2 * style.quiet;
  const frame = FRAME_DRAW[style.frame](side, job.caption, {
    ink: style.fg,
    paper: style.clear ? null : style.bg,
  });
  const logo = hole && logoNodes(hole, job, ink);
  const defs = [
    ...(style.fill === "solid" ? [] : [gradient(`${id}-ink`, size, style)]),
    ...(logo?.defs ?? []),
  ];
  const [width, height] = [num(frame.width), num(frame.height)];
  const attrs: Attrs = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: `0 0 ${width} ${height}`,
  };
  return {
    width,
    height,
    matrix,
    root: node("svg", attrs, [
      ...(defs.length ? [node("defs", {}, defs)] : []),
      ...frame.parts,
      node(
        "g",
        {
          transform: `translate(${num(frame.x + style.quiet)} ${num(frame.y + style.quiet)})`,
        },
        [
          node("path", { d: modulePath(style.modules, size, on), fill: ink }),
          node("path", {
            d: eyePath(style.eye, size),
            fill: eyes,
            fillRule: "evenodd",
          }),
          node("path", { d: ballPath(style.ball, size), fill: eyes }),
          ...(logo?.parts ?? []),
        ],
      ),
    ]),
  };
}
