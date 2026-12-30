import type { ReactNode } from "react";

import type { Sketch } from "@/lib/help/types";

/* Every sketch is drawn on 296 × 120. */
const Page = ({
  x,
  y = 18,
  w = 60,
  h = 84,
}: {
  x: number;
  y?: number;
  w?: number;
  h?: number;
}) => (
  <rect
    x={x}
    y={y}
    width={w}
    height={h}
    rx="3"
    className="fill-surface stroke-muted"
  />
);

const Word = ({
  x,
  y,
  children,
}: {
  x: number;
  y: number;
  children: ReactNode;
}) => (
  <text x={x} y={y} textAnchor="middle" className="fill-fg text-[11px]">
    {children}
  </text>
);

const accent = "fill-accent-soft stroke-accent";
const line = "fill-none stroke-accent";

/** A landscape photo of a hill, as the thing being fitted. */
const Photo = ({
  x,
  y,
  w,
  h,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} className={accent} />
    <path
      d={`M${x} ${y + h}l${w * 0.35} ${-h * 0.6}l${w * 0.25} ${h * 0.35}l${w * 0.15} ${-h * 0.2}L${x + w} ${y + h}z`}
      className="fill-accent stroke-none"
    />
  </g>
);

const SHEETS = [0, 1, 2, 3];

const DRAWINGS: Record<Sketch, ReactNode> = {
  "sheet-order": (
    <>
      <Page x={110} y={10} w={76} h={100} />
      {SHEETS.map((i) => (
        <g key={i}>
          <rect
            x={116 + (i % 2) * 33}
            y={16 + Math.floor(i / 2) * 45}
            width="31"
            height="43"
            className={accent}
          />
          <Word x={131.5 + (i % 2) * 33} y={42 + Math.floor(i / 2) * 45}>
            {i + 1}
          </Word>
        </g>
      ))}
    </>
  ),
  "crop-margins": (
    <>
      <Page x={106} y={8} w={84} h={104} />
      <rect x="118" y="28" width="60" height="70" className={accent} />
      <Word x={148} y={22}>
        Top
      </Word>
      <Word x={148} y={67}>
        Stays
      </Word>
      <Word x={76} y={67}>
        Left →
      </Word>
      <Word x={222} y={67}>
        ← Right
      </Word>
    </>
  ),
  "split-modes": (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <Page x={18 + i * 38 + Math.floor(i / 2) * 18} y={30} w={34} h={46} />
          <Word x={35 + i * 38 + Math.floor(i / 2) * 18} y={57}>
            {i + 1}
          </Word>
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <path d={`M${18 + i * 94} 86h72`} className={line} strokeWidth="2" />
          <Word x={54 + i * 94} y={102}>
            File {i + 1}
          </Word>
        </g>
      ))}
    </>
  ),
  "qr-recovery": (
    <>
      {[7, 15, 25, 30].map((share, i) => (
        <g key={share}>
          <rect
            x={26 + i * 66}
            y="22"
            width="46"
            height="46"
            className="fill-surface stroke-muted"
          />
          <rect
            x={26 + i * 66}
            y={68 - (46 * share) / 100}
            width="46"
            height={(46 * share) / 100}
            className="fill-accent stroke-none"
          />
          <Word x={49 + i * 66} y={86}>
            {"LMQH"[i]}
          </Word>
          <Word x={49 + i * 66} y={101}>
            {share}%
          </Word>
        </g>
      ))}
    </>
  ),
  "image-fit": (
    <>
      <rect
        x="40"
        y="16"
        width="70"
        height="70"
        className="fill-none stroke-muted"
        strokeDasharray="4 3"
      />
      <Photo x={40} y={34} w={70} h={35} />
      <Word x={75} y={104}>
        Fit inside
      </Word>
      <rect
        x="186"
        y="16"
        width="70"
        height="70"
        className="fill-none stroke-muted"
      />
      <Photo x={186} y={16} w={70} h={70} />
      <Word x={221} y={104}>
        Stretch
      </Word>
    </>
  ),
  "page-fit": (
    <>
      <Page x={48} y={10} w={54} h={76} />
      <Photo x={52} y={36.5} w={46} h={23} />
      <Word x={75} y={104}>
        Show all of it
      </Word>
      <clipPath id="page-fit">
        <rect x="198" y="14" width="46" height="68" />
      </clipPath>
      <Page x={194} y={10} w={54} h={76} />
      <g clipPath="url(#page-fit)">
        <Photo x={153} y={14} w={136} h={68} />
      </g>
      <Word x={221} y={104}>
        Fill the page
      </Word>
    </>
  ),
  "trace-curves": (
    <>
      <path d="M22 78A28 40 0 0 1 78 78" className={line} strokeWidth="2.5" />
      <Word x={50} y={102}>
        Smooth
      </Word>
      <path
        d="M120 78L124 56L136 41L148 38L160 41L172 56L176 78"
        className={line}
        strokeWidth="2.5"
      />
      <Word x={148} y={102}>
        Straight
      </Word>
      <path
        d="M218 78V62H226V50H234V42H258V50H266V62H274V78"
        className={line}
        strokeWidth="2.5"
      />
      <Word x={246} y={102}>
        Pixels
      </Word>
    </>
  ),
  "page-corners": (
    <>
      <Page x={110} y={8} w={76} h={104} />
      {[122, 148, 174].map((x) =>
        [22, 104].map((y) => (
          <text
            key={`${x}${y}`}
            x={x}
            y={y}
            textAnchor="middle"
            className={
              x === 148 && y === 104
                ? "fill-accent text-[13px] font-bold"
                : "fill-muted text-[10px]"
            }
          >
            1
          </text>
        )),
      )}
    </>
  ),
};

/** A small still picture, where one explains better than words. */
export const SketchView = ({ name }: { name: Sketch }) => (
  <svg
    viewBox="0 0 296 120"
    aria-hidden
    className="mt-3 block w-full max-w-sm rounded-control border bg-bg"
  >
    {DRAWINGS[name]}
  </svg>
);
