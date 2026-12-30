import { encode } from "uqr";

import { sketch } from "./loop";
import { between, hash } from "./maths";

export const QR_TEXT = "https://tools.hishivam.com";
const QUIET = 3;
const PERIOD = 14;

const { data, size } = encode(QR_TEXT, { ecc: "M", border: 0 });
const SIDE = size + QUIET * 2;

const inFinder = (x: number, y: number) =>
  (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);

/** Dark modules, each with the moment it lands: a diagonal wave, roughened a little. */
const MODULES = data.flatMap((line, y) =>
  line.flatMap((dark, x) => {
    if (!dark) return [];
    const wave = (x + y) / (2 * size);
    const delay = inFinder(x, y)
      ? wave * 0.7
      : 0.3 + wave * 1.6 + hash(y * size + x) * 0.7;
    return { x, y, delay, side: hash(x * 31 + y) > 0.5 ? 1 : -1 };
  }),
);

/** The real code, readable by a phone for most of its fourteen seconds. */
const start = sketch(SIDE, SIDE, 4, (context, seconds, ink) => {
  const t = seconds % PERIOD;
  const light = document.documentElement.dataset.theme === "light";
  context.fillStyle = light ? ink.surface : ink.accent;
  context.fillRect(0, 0, SIDE, SIDE);
  context.fillStyle = light ? ink.accent : ink.accentInk;
  context.beginPath();
  for (const { x, y, delay, side } of MODULES) {
    const here =
      between(t, delay, delay + 0.7) -
      between(t, 12.4 + delay * 0.4, 12.9 + delay * 0.4);
    const away = (1 - here) * 2.6 * side;
    const ripple = Math.max(0, 1 - Math.abs(x + y - (t - 5) * 16) / 5);
    // A hair over one module, so no seams show between neighbours.
    const edge = 0.16 + here * 0.86 - ripple * 0.2 * here;
    const inset = QUIET + (1 - edge) / 2;
    context.rect(x + inset + away, y + inset - away, edge, edge);
  }
  context.fill();
});

export const QrMini = () => (
  <canvas
    ref={start}
    role="img"
    aria-label={`QR code for ${QR_TEXT}`}
    className="block aspect-square w-full"
  />
);
