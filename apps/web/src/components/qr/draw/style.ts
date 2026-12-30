import { z } from "zod";

export const MODULES = [
  "square",
  "rounded",
  "liquid",
  "dots",
  "diamond",
  "tiles",
  "bars-v",
  "bars-h",
] as const;
export const EYES = ["square", "rounded", "circle", "leaf", "cut"] as const;
export const BALLS = ["square", "rounded", "circle", "leaf", "cut"] as const;
export const FRAMES = ["none", "card", "bubble", "corners", "ticket"] as const;

export type ModuleStyle = (typeof MODULES)[number];
export type EyeStyle = (typeof EYES)[number];
export type BallStyle = (typeof BALLS)[number];
export type FrameStyle = (typeof FRAMES)[number];

const colour = (value: string) =>
  z
    .string()
    .regex(/^#[\da-f]{6}$/i)
    .default(value);

export const zStyle = z.object({
  modules: z.enum(MODULES).default("rounded"),
  eye: z.enum(EYES).default("rounded"),
  ball: z.enum(BALLS).default("rounded"),
  fill: z.enum(["solid", "linear", "radial"]).default("solid"),
  fg: colour("#0b0f14"),
  fg2: colour("#3b5bdb"),
  angle: z.number().int().min(0).max(360).default(45),
  bg: colour("#ffffff"),
  clear: z.boolean().default(false),
  ownEyes: z.boolean().default(false),
  eyeColor: colour("#0b0f14"),
  logo: z.enum(["none", "glyph", "picture"]).default("none"),
  logoSize: z.number().int().min(12).max(30).default(22),
  logoShape: z.enum(["square", "circle"]).default("square"),
  frame: z.enum(FRAMES).default("none"),
  caption: z.string().max(40).default(""),
  ecc: z.enum(["L", "M", "Q", "H"]).default("M"),
  quiet: z.number().int().min(0).max(8).default(4),
});
export type QrStyle = z.infer<typeof zStyle>;
export const plainStyle = zStyle.parse({});

type Look = Pick<QrStyle, "modules" | "eye" | "ball" | "fg" | "bg"> &
  Partial<Pick<QrStyle, "fill" | "fg2" | "angle" | "ownEyes" | "eyeColor">>;

export const PRESETS: { name: string; look: Look }[] = [
  {
    name: "Ink",
    look: {
      modules: "rounded",
      eye: "rounded",
      ball: "rounded",
      fg: "#0b0f14",
      bg: "#ffffff",
    },
  },
  {
    name: "Classic",
    look: {
      modules: "square",
      eye: "square",
      ball: "square",
      fg: "#000000",
      bg: "#ffffff",
    },
  },
  {
    name: "Lagoon",
    look: {
      modules: "liquid",
      eye: "circle",
      ball: "circle",
      fg: "#00527a",
      fg2: "#0a7d5c",
      fill: "linear",
      angle: 45,
      bg: "#f2fbf8",
    },
  },
  {
    name: "Marigold",
    look: {
      modules: "dots",
      eye: "circle",
      ball: "circle",
      fg: "#7a2e00",
      bg: "#fff4d6",
      ownEyes: true,
      eyeColor: "#b23a00",
    },
  },
  {
    name: "Barcode",
    look: {
      modules: "bars-v",
      eye: "rounded",
      ball: "rounded",
      fg: "#1a1446",
      bg: "#ffffff",
      ownEyes: true,
      eyeColor: "#5b2be0",
    },
  },
  {
    name: "Orchid",
    look: {
      modules: "tiles",
      eye: "leaf",
      ball: "leaf",
      fg: "#6b1a8f",
      fg2: "#b3124f",
      fill: "radial",
      bg: "#fff5fb",
    },
  },
  {
    name: "Forest",
    look: {
      modules: "diamond",
      eye: "cut",
      ball: "cut",
      fg: "#14452f",
      bg: "#eef5e4",
    },
  },
  {
    name: "Rail",
    look: {
      modules: "bars-h",
      eye: "leaf",
      ball: "leaf",
      fg: "#8f1420",
      bg: "#fff8f2",
    },
  },
];

/** Everything a preset decides, so switching between two leaves nothing of the first behind. */
export const presetValues = (look: Look) => ({
  fill: plainStyle.fill,
  fg2: plainStyle.fg2,
  angle: plainStyle.angle,
  ownEyes: plainStyle.ownEyes,
  eyeColor: plainStyle.eyeColor,
  clear: false,
  ...look,
});
