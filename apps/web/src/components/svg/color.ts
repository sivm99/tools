import { NAMED_COLORS } from "./named-colors";

/** `hex` is six lowercase digits without the #; `alpha` two digits, or "" when solid. */
export type Color = { hex: string; alpha: string };
type Oklch = { l: number; c: number; h: number };

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const byte = (n: number) =>
  Math.round(clamp(n) * 255)
    .toString(16)
    .padStart(2, "0");

const alphaOf = (part: string | undefined) => {
  if (!part) return "";
  const value = part.endsWith("%")
    ? Number.parseFloat(part) / 100
    : Number(part);
  return Number.isFinite(value) && value < 1 ? byte(value) : "";
};

function fromHsl(h: number, s: number, l: number) {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return byte(channel(0)) + byte(channel(8)) + byte(channel(4));
}

export function parseColor(text: string): Color | null {
  const value = text.trim().toLowerCase();
  const named = NAMED_COLORS.get(value);
  if (named) return { hex: named, alpha: "" };
  const digits = /^#([0-9a-f]{3,8})$/.exec(value)?.[1];
  if (digits) {
    if (digits.length === 5 || digits.length === 7) return null;
    const full = digits.length < 6 ? digits.replace(/./g, "$&$&") : digits;
    const alpha = full.slice(6);
    return { hex: full.slice(0, 6), alpha: alpha === "ff" ? "" : alpha };
  }
  const [, model, inside] = /^(rgb|hsl)a?\(([^)]*)\)$/.exec(value) ?? [];
  if (!model || !inside) return null;
  const [a, b, c, alpha] = inside.trim().split(/[\s,/]+/);
  const [x, y, z] = [a, b, c].map((n) => Number.parseFloat(n ?? ""));
  if (![x, y, z].every(Number.isFinite)) return null;
  const hex =
    model === "hsl"
      ? fromHsl(((x! % 360) + 360) % 360, clamp(y! / 100), clamp(z! / 100))
      : [a!, b!, c!]
          .map((n) =>
            byte(Number.parseFloat(n) / (n.endsWith("%") ? 100 : 255)),
          )
          .join("");
  return { hex, alpha: alphaOf(alpha) };
}

const toLinear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const toGamma = (v: number) =>
  v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;

function toOklab(hex: string): [number, number, number] {
  const n = Number.parseInt(hex, 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
    toLinear(v / 255),
  ) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function linearRgb([L, a, b]: [number, number, number]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const fromOklab = (lab: [number, number, number]) =>
  linearRgb(lab)
    .map((v) => byte(toGamma(clamp(v))))
    .join("");

export function toOklch(hex: string): Oklch {
  const [l, a, b] = toOklab(hex);
  return { l, c: Math.hypot(a, b), h: Math.atan2(b, a) };
}

/** Less colourful until the screen can show it, so lightness and hue stay true. */
export function fromOklch({ l, c, h }: Oklch) {
  let chroma = c;
  for (let i = 0; i < 24; i++) {
    const rgb = linearRgb([l, chroma * Math.cos(h), chroma * Math.sin(h)]);
    if (rgb.every((v) => v > -0.002 && v < 1.002)) break;
    chroma *= 0.92;
  }
  return fromOklab([l, chroma * Math.cos(h), chroma * Math.sin(h)]);
}

export function shiftHue(hex: string, degrees: number) {
  const { l, c, h } = toOklch(hex);
  return fromOklch({ l, c, h: h + (degrees * Math.PI) / 180 });
}

/** The same light and dark, in one hue. */
export function tint(hex: string, toward: string) {
  const { l } = toOklch(hex);
  const { c, h } = toOklch(toward);
  return fromOklch({ l, c: c * Math.min(1, 6 * l * (1 - l)), h });
}

/** Between two colours, 0 to 1, mixed the way eyes do. */
export function mix(from: string, to: string, t: number) {
  const a = toOklab(from);
  const b = toOklab(to);
  return fromOklab(
    [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as [
      number,
      number,
      number,
    ],
  );
}
