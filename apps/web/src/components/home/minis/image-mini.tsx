import { formatBytes } from "@/lib/utils";

import { redraw, say, sketch } from "./loop";
import { between, mix } from "./maths";
import { type Version, versions } from "./picture";

const WIDTH = 320;
const HEIGHT = 200;
const SWEEP = 5;

let shots: Version[] = [];
let asked = false;

function load() {
  if (asked) return;
  asked = true;
  void versions().then((made) => {
    shots = made;
    redraw();
  });
}

const start = sketch(WIDTH, HEIGHT, 0.9, (context, t, ink) => {
  load();
  const [original, ...smaller] = shots;
  if (!original || !smaller.length) return;
  const round = Math.floor(t / SWEEP);
  const now = smaller[round % smaller.length]!;
  const before = smaller[(round + smaller.length - 1) % smaller.length]!;
  const phase = (t % SWEEP) / SWEEP;
  // Furthest right when the quality changes, so the change itself is never seen.
  const line = WIDTH / 2 + Math.cos(phase * Math.PI * 2) * WIDTH * 0.46;
  const from = round % smaller.length === 0 ? original : before;
  const bytes = mix(from.bytes, now.bytes, between(phase, 0, 0.36));

  context.drawImage(original.bitmap, 0, 0, WIDTH, HEIGHT);
  context.save();
  context.beginPath();
  context.rect(line, 0, WIDTH, HEIGHT);
  context.clip();
  context.imageSmoothingEnabled = false;
  context.drawImage(now.bitmap, 0, 0, WIDTH, HEIGHT);
  context.restore();

  context.fillStyle = ink.accent;
  context.fillRect(line - 1, 0, 2, HEIGHT);
  context.beginPath();
  context.roundRect(line - 9, HEIGHT / 2 - 14, 18, 28, 6);
  context.fill();
  context.strokeStyle = ink.accentInk;
  context.lineWidth = 1.6;
  context.beginPath();
  for (const side of [-1, 1]) {
    context.moveTo(line + side * 2.5, HEIGHT / 2 - 3.5);
    context.lineTo(line + side * 6, HEIGHT / 2);
    context.lineTo(line + side * 2.5, HEIGHT / 2 + 3.5);
  }
  context.stroke();
  say(
    context.canvas,
    `${formatBytes(original.bytes)} → ${formatBytes(Math.round(bytes))}`,
  );
});

export const ImageMini = () => (
  <canvas
    ref={start}
    role="img"
    aria-label="A picture before and after compression"
    className="block aspect-[8/5] w-full"
  />
);
