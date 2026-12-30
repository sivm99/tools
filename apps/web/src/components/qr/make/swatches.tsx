import type { ReactNode } from "react";

import { ballPath, eyePath } from "../draw/eyes";
import { FRAME_DRAW } from "../draw/frames";
import { modulePath } from "../draw/modules";
import { node } from "../draw/node";
import { drawQr } from "../draw/qr-svg";
import {
  BALLS,
  EYES,
  FRAMES,
  MODULES,
  plainStyle,
  PRESETS,
  presetValues,
} from "../draw/style";
import { SvgView } from "../draw/svg-view";

const PATTERN = ["11010", "10111", "01100", "11011", "10110"];
const isDark = (x: number, y: number) => PATTERN[y]?.[x] === "1";

/** A small picture with its name for screen readers and as a tooltip. */
const option = <T extends string>(
  value: T,
  name: string,
  picture: ReactNode,
) => ({
  value,
  title: name,
  label: (
    <span className="grid h-10 place-items-center text-fg">
      {picture}
      <span className="sr-only">{name}</span>
    </span>
  ),
});

const Shape = ({ box, d }: { box: string; d: string }) => (
  <svg viewBox={box} className="size-7" aria-hidden>
    <path d={d} fill="currentColor" fillRule="evenodd" />
  </svg>
);

const NAMES = {
  square: "Square",
  rounded: "Rounded",
  liquid: "Liquid",
  dots: "Dots",
  diamond: "Diamonds",
  tiles: "Tiles",
  "bars-v": "Upright bars",
  "bars-h": "Flat bars",
  circle: "Circle",
  leaf: "Leaf",
  cut: "Cut corners",
  none: "None",
  card: "Card",
  bubble: "Bubble",
  corners: "Corners",
  ticket: "Ticket",
};

export const MODULE_OPTIONS = MODULES.map((style) =>
  option(
    style,
    NAMES[style],
    <svg viewBox="0 0 5 5" className="size-8" aria-hidden>
      <path d={modulePath(style, 5, isDark)} fill="currentColor" />
    </svg>,
  ),
);
export const EYE_OPTIONS = EYES.map((style) =>
  option(style, NAMES[style], <Shape box="0 0 7 7" d={eyePath(style, 40)} />),
);
export const BALL_OPTIONS = BALLS.map((style) =>
  option(
    style,
    NAMES[style],
    <Shape box="1.5 1.5 4 4" d={ballPath(style, 40)} />,
  ),
);

export const FRAME_OPTIONS = FRAMES.map((style) => {
  const { width, height, x, y, parts } = FRAME_DRAW[style](33, "", {
    ink: "currentColor",
    paper: null,
  });
  const code = node("path", {
    d: `M${x + 6} ${y + 6}h21v21h-21z`,
    fill: "currentColor",
    opacity: style === "none" ? 1 : 0.35,
  });
  const root = node("svg", { viewBox: `-1 -1 ${width + 2} ${height + 2}` }, [
    ...parts,
    code,
  ]);
  return option(
    style,
    NAMES[style],
    <SvgView root={root} className="h-9 w-8" />,
  );
});

export const PRESET_DRAWINGS = PRESETS.map(({ name, look }, i) => ({
  name,
  look,
  root: drawQr({
    text: "n3y.in",
    type: "website",
    style: { ...plainStyle, ...presetValues(look), quiet: 2 },
    caption: "",
    picture: null,
    id: `preset-${i}`,
  })!.root,
}));
