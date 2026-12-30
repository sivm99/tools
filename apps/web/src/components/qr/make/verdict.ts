import { drawQr, type QrJob } from "../draw/qr-svg";
import type { QrStyle } from "../draw/style";
import { readCanvas } from "../read/read-codes";
import { toCanvas } from "./export";

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
function luminance(colour: string) {
  const value = Number.parseInt(colour.slice(1), 16);
  return (
    0.2126 * channel(value >> 16) +
    0.7152 * channel((value >> 8) & 255) +
    0.0722 * channel(value & 255)
  );
}

/** Of the least visible colour in the code. See-through codes are judged on white paper. */
export function contrastOf(style: QrStyle) {
  const paper = luminance(style.clear ? "#ffffff" : style.bg);
  const inks = [
    style.fg,
    ...(style.fill === "solid" ? [] : [style.fg2]),
    ...(style.ownEyes ? [style.eyeColor] : []),
  ].map(luminance);
  const ratios = inks.map(
    (ink) => (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05),
  );
  return {
    ratio: Math.min(...ratios),
    inverted: inks.some((ink) => ink > paper),
  };
}

export type Verdict = {
  level: "good" | "risky" | "bad";
  title: string;
  advice: string[];
};

/** `reads` is what really happened when the picture was read back. */
export function judge(
  { style, text }: Pick<QrJob, "style" | "text">,
  reads: boolean,
): Verdict {
  const { ratio, inverted } = contrastOf(style);
  const shown = ratio.toFixed(1);
  const hasLogo = style.logo !== "none";
  const round = (shape: string) => shape === "circle";
  const advice = [
    ratio < 4 &&
      `Contrast is ${shown}:1. Use a darker code or a lighter background.`,
    inverted &&
      "Light codes on dark confuse some scanners. Swap the two colours.",
    style.quiet < 2 && "Leave more empty space around the code.",
    !reads && hasLogo && style.logoSize > 18 && "Make the logo smaller.",
    !reads &&
      round(style.eye) !== round(style.ball) &&
      "Give the corners and their centres the same shape.",
    !reads && "Try a plainer pattern, like Rounded.",
    text.length > 500 && "It holds a lot of text, so print it large.",
  ].filter((line) => typeof line === "string");
  if (!reads || ratio < 2.5)
    return { level: "bad", title: "Won't scan reliably", advice };
  if (advice.length)
    return { level: "risky", title: "Scans, with a risk", advice };
  return { level: "good", title: "Scans fine", advice };
}

/** Draws the code, then reads the picture as a phone would, from near and from further away. */
export async function readsBack(job: QrJob) {
  const drawing = drawQr(job);
  if (!drawing) return false;
  for (const pixelsPerModule of [5, 8, 3]) {
    const width = Math.round(drawing.width * pixelsPerModule);
    const canvas = await toCanvas(drawing, width, "#ffffff");
    const codes = await readCanvas(canvas, false);
    if (codes.some((code) => code.text === job.text)) return true;
  }
  return false;
}

/** Smallest width that still scans, in mm: a tenth of the distance, more for dense codes. */
export function printWidth(
  { size, width }: { size: number; width: number },
  awayCm: number,
) {
  const code = Math.max(awayCm * Math.max(1, size / 33), size * 0.4, 15);
  return Math.ceil((code * width) / size);
}
