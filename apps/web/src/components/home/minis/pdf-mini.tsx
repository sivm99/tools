import { play, say } from "./loop";
import { ease, mix } from "./maths";

type Pose = { x: number; y: number; turn: number; size: number };
const COUNT = 5;
const PERIOD = 13;
const ORDER = [3, 0, 4, 1, 2];

const row = (slot: number): Pose => ({
  x: 48 + slot * 56,
  y: 100 + (slot % 2 ? 9 : -9),
  turn: (slot - 2) * 2.5,
  size: 1,
});
/** Each move starts at its second and takes one. */
const MOVES: { at: number; says: string; to: (page: number) => Pose }[] = [
  { at: 0, says: "2 PDFs, 5 pages", to: row },
  { at: 2.4, says: "new order", to: (page) => row(ORDER[page]!) },
  {
    at: 5,
    says: "1 PDF, 5 pages",
    to: (page) => ({
      x: 154 + ORDER[page]! * 4,
      y: 94 + ORDER[page]! * 4,
      turn: 0,
      size: 1.75,
    }),
  },
  {
    at: 8.6,
    says: "split after page 2",
    to: (page) => {
      const slot = ORDER[page]!;
      const left = slot < 2;
      return {
        x: (left ? 96 : 212) + slot * 4,
        y: 92 + slot * 4,
        turn: left ? -5 : 4,
        size: 1.45,
      };
    },
  },
  { at: 11.4, says: "2 PDFs, 5 pages", to: row },
];

function poseAt(t: number, page: number): Pose {
  const time = t - page * 0.09;
  const next = MOVES.findLastIndex((move) => time >= move.at);
  const to = MOVES[Math.max(0, next)]!;
  const from = MOVES[Math.max(0, next - 1)]!;
  const k = ease(time - to.at);
  const a = from.to(page);
  const b = to.to(page);
  const hop = Math.sin(k * Math.PI) * (page % 2 ? 26 : -26);
  return {
    x: mix(a.x, b.x, k),
    y: mix(a.y, b.y, k) + (next === 1 ? hop : 0),
    turn: mix(a.turn, b.turn, k),
    size: mix(a.size, b.size, k),
  };
}

function start(svg: SVGSVGElement | null) {
  if (!svg) return;
  const pages = [...svg.querySelectorAll<SVGGElement>("[data-page]")];
  // Painted back to front: the first page of the new order lies on top.
  return play(svg, 1.2, (seconds) => {
    const t = seconds % PERIOD;
    for (const element of pages) {
      const { x, y, turn, size } = poseAt(t, Number(element.dataset.page));
      const breathe = Math.sin(seconds * 1.4 + x / 40) * 1.6;
      element.setAttribute(
        "transform",
        `translate(${x.toFixed(2)} ${(y + breathe).toFixed(2)}) rotate(${turn.toFixed(2)}) scale(${size.toFixed(3)})`,
      );
    }
    say(svg, MOVES.findLast((move) => t >= move.at)!.says);
  });
}

const BODIES = [
  "M-17-10h34M-17-4h34M-17 2h26M-17 8h34M-17 14h20",
  "M-17-22h20M-17-16h34M-17 14h34M-17 20h24",
  "M-17-22h34M-17-16h34M-17-10h18M-17 20h34",
  "M-17-22h14M-17 2h34M-17 8h34M-17 14h34M-17 20h12",
  "M-17-22h34M-17-16h26M-17-10h34M-17-4h34M-17 2h30M-17 8h34",
];
const EXTRAS = [
  <path key="0" d="M-17-26h34v10h-34z" />,
  <path key="1" d="M-17 8l9-12 7 7 8-11 10 16z" />,
  <path key="2" d="M-15 14v-10h6v10zM-5 14v-16h6v16zM5 14v-7h6v7z" />,
  <circle key="3" cx="7" cy="-13" r="9" />,
  <path key="4" d="M3 14h14v8H3z" />,
];

export const PdfMini = () => (
  <svg ref={start} viewBox="0 0 320 200" className="block w-full" aria-hidden>
    {Array.from({ length: COUNT }, (_, page) => page)
      .sort((a, b) => ORDER[b]! - ORDER[a]!)
      .map((page) => (
        <g key={page} data-page={page}>
          <path
            d="M-23-33h36l10 10v56h-46z"
            fill={page < 2 ? "var(--accent-soft)" : "var(--surface)"}
            stroke="var(--accent)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M13-33v10h10z"
            fill="var(--accent)"
            fillOpacity={page < 2 ? 1 : 0.35}
          />
          <path
            d={BODIES[page]}
            stroke="var(--fg)"
            strokeOpacity="0.38"
            strokeWidth="1.6"
          />
          <g fill="var(--accent)" fillOpacity={page < 2 ? 0.95 : 0.55}>
            {EXTRAS[page]}
          </g>
          <text
            x="17"
            y="30"
            textAnchor="end"
            fontSize="6"
            fill="var(--muted)"
            className="font-mono"
          >
            {page + 1}
          </text>
        </g>
      ))}
  </svg>
);
