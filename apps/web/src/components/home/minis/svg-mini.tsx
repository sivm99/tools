import { play, say } from "./loop";
import { between } from "./maths";

type Point = [number, number];
const COUNT = 7;
const HELD = 1;
const PERIOD = 7;
const GHOSTS = 6;

/** How far the cursor has pulled its point, from 0 to 1. */
const pull = (t: number) => {
  const time = ((t % PERIOD) + PERIOD) % PERIOD;
  return between(time, 0.6, 2) - between(time, 3.6, 5.6);
};

const pointsAt = (t: number): Point[] =>
  Array.from({ length: COUNT }, (_, i) => {
    const angle =
      (i / COUNT) * Math.PI * 2 - 1.9 + Math.sin(t * 0.31 + i) * 0.12;
    const radius =
      58 +
      13 * Math.sin(t * 0.72 + i * 1.9) +
      8 * Math.sin(t * 1.13 + i * 0.7) +
      (i === HELD ? pull(t) * 24 : 0);
    return [
      160 + Math.cos(angle) * radius * 1.5,
      100 + Math.sin(angle) * radius,
    ];
  });

const show = (...values: number[]) => values.map((v) => v.toFixed(1)).join(" ");

/** A closed curve through every point: each one's handles lie along the line between its neighbours. */
function curve(points: Point[]) {
  const at = (i: number) => points[(i + points.length) % points.length]!;
  const handles = points.map(([x, y], i) => {
    const dx = (at(i + 1)[0] - at(i - 1)[0]) / 5.2;
    const dy = (at(i + 1)[1] - at(i - 1)[1]) / 5.2;
    return { into: [x - dx, y - dy], out: [x + dx, y + dy] } as const;
  });
  const outline = points
    .map((_, i) => {
      const next = (i + 1) % points.length;
      return `C${show(...handles[i]!.out, ...handles[next]!.into, ...at(next))}`;
    })
    .join("");
  return { d: `M${show(...at(0))}${outline}Z`, handles };
}

function start(svg: SVGSVGElement | null) {
  if (!svg) return;
  const part = (name: string) => svg.querySelector(`[data-part="${name}"]`)!;
  const ghosts = [...svg.querySelectorAll("[data-ghost]")];
  return play(svg, 3, (t) => {
    const points = pointsAt(t);
    const { d, handles } = curve(points);
    ghosts.forEach((ghost, i) =>
      ghost.setAttribute("d", curve(pointsAt(t - (i + 1) * 0.42)).d),
    );
    part("shape").setAttribute("d", d);
    part("arms").setAttribute(
      "d",
      handles.map((h) => `M${show(...h.into)}L${show(...h.out)}`).join(""),
    );
    part("ends").setAttribute(
      "d",
      handles
        .flatMap((h) => [h.into, h.out])
        .map(
          ([x, y]) =>
            `M${show(x - 2.4, y)}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0`,
        )
        .join(""),
    );
    part("anchors").setAttribute(
      "d",
      points.map(([x, y]) => `M${show(x - 3.5, y - 3.5)}h7v7h-7z`).join(""),
    );
    part("cursor").setAttribute(
      "transform",
      `translate(${show(...points[HELD]!)})`,
    );
    say(svg, `${COUNT} points, ${d.length} bytes`);
  });
}

export const SvgMini = () => (
  <svg ref={start} viewBox="0 0 320 200" className="block w-full" aria-hidden>
    <g fill="none" stroke="var(--accent)">
      {Array.from({ length: GHOSTS }, (_, i) => (
        <path key={i} data-ghost="" strokeOpacity={0.34 - i * 0.05} />
      ))}
    </g>
    <path
      data-part="shape"
      fill="var(--accent)"
      fillOpacity="0.16"
      stroke="var(--accent)"
      strokeWidth="2"
    />
    <path data-part="arms" stroke="var(--fg)" strokeOpacity="0.45" />
    <path data-part="ends" fill="var(--fg)" />
    <path
      data-part="anchors"
      fill="var(--surface)"
      stroke="var(--accent)"
      strokeWidth="1.5"
    />
    <path
      data-part="cursor"
      d="M1 1l4 15 3.4-6 6.6-2z"
      fill="var(--fg)"
      stroke="var(--bg)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);
