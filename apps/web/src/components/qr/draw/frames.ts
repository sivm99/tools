import { boxPath } from "./eyes";
import { node, num, type SvgNode } from "./node";
import type { FrameStyle } from "./style";

export type Paint = {
  ink: string;
  /** Behind the code; null when it is see-through. */
  paper: string | null;
};
export type Framed = {
  width: number;
  height: number;
  /** Where the code, quiet zone included, sits. */
  x: number;
  y: number;
  parts: SvgNode[];
};

export const FONT = "Space Grotesk Variable";

function captionNode(
  caption: string,
  box: { x: number; y: number; width: number; height: number },
  fill: string,
) {
  const letters = [...caption].length;
  const size = Math.min(
    box.height * 0.5,
    (box.width * 0.9) / Math.max(1, letters * 0.6),
  );
  return node(
    "text",
    {
      x: num(box.x + box.width / 2),
      y: num(box.y + box.height / 2 + size * 0.34),
      fontFamily: `'${FONT}', 'Space Grotesk', system-ui, sans-serif`,
      fontSize: num(size),
      fontWeight: 600,
      textAnchor: "middle",
      fill,
    },
    [caption],
  );
}

const area = (d: string, fill: string) =>
  node("path", { d, fill, fillRule: "evenodd" });

type Draw = (side: number, caption: string, paint: Paint) => Framed;

const card: Draw = (side, caption, { ink, paper }) => {
  const u = side / 33;
  const edge = 1.2 * u;
  const foot = 6.6 * u;
  const [width, height] = [side + 2 * edge, side + edge + foot];
  const window = boxPath(edge, edge, side, side, 1.6 * u);
  return {
    width,
    height,
    x: edge,
    y: edge,
    parts: [
      ...(paper ? [area(window, paper)] : []),
      area(boxPath(0, 0, width, height, 2.8 * u) + window, ink),
      captionNode(
        caption,
        { x: 0, y: edge + side, width, height: foot },
        paper ?? "#ffffff",
      ),
    ],
  };
};

const bubble: Draw = (side, caption, { ink, paper }) => {
  const u = side / 33;
  const [gap, tall] = [2 * u, 6.4 * u];
  const top = side + gap;
  const middle = side / 2;
  const pointer = `M${num(middle - 1.8 * u)} ${num(top + 0.1 * u)}l${num(1.8 * u)} ${num(-1.6 * u)}l${num(1.8 * u)} ${num(1.6 * u)}z`;
  return {
    width: side,
    height: top + tall,
    x: 0,
    y: 0,
    parts: [
      ...(paper ? [area(boxPath(0, 0, side, side, 2 * u), paper)] : []),
      node("path", {
        d: boxPath(0, top, side, tall, tall / 2) + pointer,
        fill: ink,
      }),
      captionNode(
        caption,
        { x: tall / 2, y: top, width: side - tall, height: tall },
        paper ?? "#ffffff",
      ),
    ],
  };
};

const corners: Draw = (side, caption, { ink, paper }) => {
  const u = side / 33;
  const edge = 2 * u;
  const foot = 5.4 * u;
  const [width, height] = [side + 2 * edge, side + 2 * edge + foot];
  const [a, b] = [edge, side + edge];
  const [long, r] = [5 * u, 2 * u];
  const n = num;
  const bracket = (x: number, y: number, sx: number, sy: number) =>
    `M${n(x)} ${n(y + sy * long)}v${n(-sy * (long - r))}a${n(r)} ${n(r)} 0 0 ${sx * sy > 0 ? 1 : 0} ${n(sx * r)} ${n(-sy * r)}h${n(sx * (long - r))}`;
  return {
    width,
    height,
    x: edge,
    y: edge,
    parts: [
      ...(paper ? [area(boxPath(0, 0, width, height, 2 * u), paper)] : []),
      node("path", {
        d:
          bracket(a, a, 1, 1) +
          bracket(b, a, -1, 1) +
          bracket(a, b, 1, -1) +
          bracket(b, b, -1, -1),
        fill: "none",
        stroke: ink,
        strokeWidth: n(0.9 * u),
        strokeLinecap: "round",
      }),
      captionNode(
        caption,
        { x: edge, y: b, width: side, height: foot + edge * 0.6 },
        ink,
      ),
    ],
  };
};

const ticket: Draw = (side, caption, { ink, paper }) => {
  const u = side / 33;
  const line = 0.45 * u;
  const pad = 1.2 * u;
  const [width, tear] = [side + 2 * pad, side + 2 * pad];
  const height = tear + 7 * u;
  const [r, notch] = [2.2 * u, 1.5 * u];
  const n = num;
  const [w, h] = [width - line, height - line];
  const o = line / 2;
  const down = tear - notch - o - r;
  const rest = h + o - r - tear - notch;
  const bite = (sweep: string) => `a${n(notch)} ${n(notch)} 0 0 0 ${sweep}`;
  const turn = (x: number, y: number) =>
    `a${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y)}`;
  const shape = [
    `M${n(o + r)} ${n(o)}h${n(w - 2 * r)}${turn(r, r)}v${n(down)}`,
    `${bite(`0 ${n(2 * notch)}`)}v${n(rest)}${turn(-r, r)}`,
    `h${n(2 * r - w)}${turn(-r, -r)}v${n(-rest)}`,
    `${bite(`0 ${n(-2 * notch)}`)}v${n(-down)}${turn(r, -r)}z`,
  ].join("");
  return {
    width,
    height,
    x: pad,
    y: pad,
    parts: [
      node("path", {
        d: shape,
        fill: paper ?? "none",
        stroke: ink,
        strokeWidth: n(line),
      }),
      node("path", {
        d: `M${n(notch + 1.4 * u)} ${n(tear)}H${n(width - notch - u)}`,
        fill: "none",
        stroke: ink,
        strokeWidth: n(line),
        strokeDasharray: `${n(u)} ${n(u)}`,
      }),
      captionNode(
        caption,
        { x: pad, y: tear, width: side, height: 7 * u },
        ink,
      ),
    ],
  };
};

const bare: Draw = (side, _caption, { paper }) => ({
  width: side,
  height: side,
  x: 0,
  y: 0,
  parts: paper ? [area(boxPath(0, 0, side, side, 0), paper)] : [],
});

export const FRAME_DRAW: Record<FrameStyle, Draw> = {
  none: bare,
  card,
  bubble,
  corners,
  ticket,
};
