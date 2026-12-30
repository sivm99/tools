import { type Ink, say, sketch } from "./loop";
import { between, mix } from "./maths";

const HOST = "https://example.com";
const LONG = `${HOST}/shoes?utm_source=mail&utm_campaign=june&fbclid=PAZXh0`;
const SHORT = "n3y.in/tools";
const WIDTH = 250;
const HEIGHT = 150;
const STEP = 5.9;
const PERIOD = 12;

type Spot = { x: number; y: number; angle: number };

/** Walks a sine wave leftwards from `right` and gives the spot every STEP of rope. */
function rope(right: number, height: number, phase: number, spots: number) {
  const k = (Math.PI * 2) / 112;
  const list: Spot[] = [];
  let x = right;
  while (list.length < spots) {
    // The wave dies down towards the mouth, so the rope goes in straight.
    const calm = Math.min(1, (right - x) / 46);
    const slope = height * calm * k * Math.cos(x * k + phase);
    list.push({
      x,
      y: HEIGHT / 2 + height * calm * Math.sin(x * k + phase),
      angle: Math.atan(slope),
    });
    x -= STEP / Math.hypot(1, slope);
  }
  return list;
}

function pill(
  context: CanvasRenderingContext2D,
  ink: Ink,
  reeled: number,
  middle: number,
  width: number,
) {
  const height = mix(14, 38, reeled);
  context.fillStyle = ink.accent;
  context.beginPath();
  context.roundRect(
    middle - width / 2,
    (HEIGHT - height) / 2,
    width,
    height,
    height / 2,
  );
  context.fill();
  context.save();
  context.clip();
  context.fillStyle = ink.accentInk;
  context.font = '600 19px "JetBrains Mono Variable", monospace';
  context.globalAlpha = between(reeled, 0.45, 1);
  context.fillText(SHORT, middle, HEIGHT / 2 + 1);
  context.restore();
}

const start = sketch(WIDTH, HEIGHT, 1.6, (context, seconds, ink) => {
  const t = seconds % PERIOD;
  const reeled = between(t, 2.6, 6) - between(t, 9.4, 11.8);
  const width = mix(14, 182, reeled);
  const middle = mix(WIDTH - 18, WIDTH / 2, reeled);
  const gone = reeled * LONG.length;

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = '500 9.8px "JetBrains Mono Variable", monospace';
  const spots = rope(
    middle - width / 2 - 3,
    mix(43, 12, reeled),
    seconds * 0.7,
    LONG.length,
  );
  const base = context.getTransform();
  for (let i = 0; i < LONG.length; i++) {
    const spot = spots[Math.floor(LONG.length - 1 - i - gone)];
    if (!spot || spot.x < -8) continue;
    context.setTransform(base);
    context.translate(spot.x, spot.y);
    context.rotate(spot.angle);
    context.fillStyle = i < HOST.length ? ink.fg : ink.muted;
    context.fillText(LONG[i]!, 0, 0);
  }
  context.setTransform(base);
  pill(context, ink, reeled, middle, width);
  say(
    context.canvas,
    `${Math.round(mix(LONG.length, SHORT.length, reeled))} characters`,
  );
});

export const LinksMini = () => (
  <canvas
    ref={start}
    role="img"
    aria-label={`A long address becomes ${SHORT}`}
    className="block aspect-[5/3] w-full"
  />
);
