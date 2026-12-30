import { STROKES } from "./draw-strokes";
import { play, say } from "./loop";
import { between, clamp, mix } from "./maths";

const PERIOD = 13;
const HANDS = [
  { color: "var(--accent)", rest: [420, 40] },
  { color: "var(--fg)", rest: [440, 70] },
] as const;

function start(svg: SVGSVGElement | null) {
  if (!svg) return;
  const lines = [...svg.querySelectorAll<SVGPathElement>("[data-stroke]")];
  const pens = [...svg.querySelectorAll<SVGGElement>("[data-pen]")];
  const lengths = lines.map((line) => line.getTotalLength());
  return play(svg, 7.4, (seconds) => {
    const t = seconds % PERIOD;
    const faded = between(t, 11.6, 12.6);
    const tips: DOMPoint[] = [];
    const last: number[] = [];
    STROKES.forEach(({ hand, from, lasts }, i) => {
      const line = lines[i]!;
      const drawn = clamp((t - from) / lasts);
      line.style.strokeDashoffset = String(1 - drawn);
      line.style.opacity = String(drawn && 1 - faded);
      if (drawn > 0 && from > (last[hand] ?? -1)) {
        last[hand] = from;
        tips[hand] = line.getPointAtLength(lengths[i]! * drawn);
      }
    });
    pens.forEach((pen, hand) => {
      const [restX, restY] = HANDS[hand]!.rest;
      const tip = tips[hand] ?? { x: restX, y: restY };
      const away = between(t, 6.4 + hand * 0.3, 7.6 + hand * 0.3);
      const x =
        mix(tip.x, restX, away) + Math.sin(seconds + hand * 2) * 3 * away;
      const y =
        mix(tip.y, restY, away) + Math.cos(seconds * 0.8 + hand) * 3 * away;
      pen.setAttribute(
        "transform",
        `translate(${x.toFixed(1)} ${y.toFixed(1)})`,
      );
    });
    say(svg, "2 people, 1 page");
  });
}

export const DrawMini = () => (
  <svg ref={start} viewBox="0 0 480 194" className="block w-full" aria-hidden>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {STROKES.map(({ d, hand, thin }) => (
        <path
          key={d}
          data-stroke=""
          d={d}
          pathLength={1}
          strokeDasharray="1 1.1"
          stroke={HANDS[hand].color}
          strokeWidth={thin ? 1.4 : 2.2}
        />
      ))}
    </g>
    {HANDS.map(({ color }) => (
      <g key={color} data-pen="">
        <path
          d="M0 0l5 18 4-7.4 8-2.6z"
          fill={color}
          stroke="var(--surface)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>
    ))}
  </svg>
);
