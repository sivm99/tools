export type Rgb = [number, number, number];
type Lab = [number, number, number];
export type Swatch = { rgb: Rgb; share: number };

const linear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const encoded = (v: number) =>
  Math.round(
    255 *
      Math.min(
        1,
        Math.max(
          0,
          v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055,
        ),
      ),
  );

export function toLab([red, green, blue]: Rgb): Lab {
  const r = linear(red);
  const g = linear(green);
  const b = linear(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function toRgb([L, a, b]: Lab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    encoded(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    encoded(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    encoded(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

const distance = (p: Lab, q: Lab) =>
  (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;

type Bin = { lab: Lab; weight: number };

/** Alike pixels are counted together, which leaves a few thousand points instead of a million. */
function bins(pixels: Uint8ClampedArray) {
  const seen = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]! < 128) continue;
    const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const sum = seen.get(key) ?? [0, 0, 0, 0];
    sum[0] += r;
    sum[1] += g;
    sum[2] += b;
    sum[3] += 1;
    seen.set(key, sum);
  }
  return [...seen.values()].map(([r, g, b, n]): Bin => ({
    lab: toLab([r / n, g / n, b / n]),
    weight: n,
  }));
}

/** Starts from the commonest colour, then from what is far from all chosen ones and common enough. */
function seeds(points: Bin[], count: number) {
  const first = points.reduce((a, b) => (b.weight > a.weight ? b : a));
  const chosen = [first.lab];
  const gap = points.map((p) => distance(p.lab, first.lab));
  while (chosen.length < Math.min(count, points.length)) {
    let best = 0;
    let score = -1;
    for (const [i, p] of points.entries()) {
      const s = gap[i]! * Math.sqrt(p.weight);
      if (s > score) [best, score] = [i, s];
    }
    if (score <= 0) break;
    const next = points[best]!.lab;
    chosen.push(next);
    for (const [i, p] of points.entries())
      gap[i] = Math.min(gap[i]!, distance(p.lab, next));
  }
  return chosen;
}

const ROUNDS = 12;

/** The main colours, most common first: k-means in OKLab, where distance is how different they look. */
export function palette(pixels: Uint8ClampedArray, count: number): Swatch[] {
  const points = bins(pixels);
  if (!points.length) return [];
  let centres = seeds(points, count);
  let weights: number[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    const sums = centres.map(() => [0, 0, 0, 0] as number[]);
    for (const { lab, weight } of points) {
      let near = 0;
      for (let c = 1; c < centres.length; c++)
        if (distance(lab, centres[c]!) < distance(lab, centres[near]!))
          near = c;
      const sum = sums[near]!;
      for (let k = 0; k < 3; k++) sum[k]! += lab[k]! * weight;
      sum[3]! += weight;
    }
    const before = centres;
    weights = sums.map((s) => s[3]!);
    centres = sums.map((s, i) =>
      s[3] ? [s[0]! / s[3], s[1]! / s[3], s[2]! / s[3]] : before[i]!,
    );
  }
  const total = weights.reduce((a, b) => a + b, 0);
  return centres
    .map((lab, i) => ({ rgb: toRgb(lab), share: weights[i]! / total }))
    .filter((s) => s.share > 0)
    .sort((a, b) => b.share - a.share);
}

export type Notation = "hex" | "oklch" | "rgb";

export function write(rgb: Rgb, as: Notation) {
  if (as === "rgb") return `rgb(${rgb.join(" ")})`;
  if (as === "hex")
    return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  const [l, a, b] = toLab(rgb);
  const chroma = Math.hypot(a, b);
  const hue = chroma < 0.002 ? 0 : (Math.atan2(b, a) * 180) / Math.PI;
  return `oklch(${(l * 100).toFixed(1)}% ${chroma.toFixed(3)} ${((hue + 360) % 360).toFixed(1)})`;
}

/** Black or white, whichever reads better on this colour. */
export const inkOn = (rgb: Rgb) => (toLab(rgb)[0] > 0.63 ? "#000" : "#fff");
