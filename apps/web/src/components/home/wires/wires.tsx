import type { SectionId } from "@/lib/catalog";
import { SECTIONS } from "@/lib/catalog";

import { play } from "../minis/loop";
import { mix } from "../minis/maths";
import { boxIn, type Branch, branches, mainWire } from "./geometry";

const TAIL = 4;
const SAMPLES = 72;

type Wire = { main: string; tools: Branch[]; spots: DOMPoint[] };

const part = (svg: Element, id: string, name: string) =>
  svg.querySelector<SVGPathElement>(
    `[data-wire="${id}"] [data-part="${name}"]`,
  );

function measure(board: HTMLElement, svg: SVGSVGElement) {
  const box = boxIn(board);
  const hub = board.querySelector("[data-hub]");
  const wires = new Map<string, Wire>();
  const frames = [...board.querySelectorAll<HTMLElement>("[data-frame]")];
  const measured = frames.map((frame) => {
    const id = frame.dataset.frame!;
    const area = frame.closest("[data-section]") ?? board;
    const links = area.querySelectorAll<HTMLElement>("[data-tool]");
    return {
      id,
      frame: box(frame),
      tools: [...links].map((a) => ({ path: a.dataset.tool!, box: box(a) })),
    };
  });
  const start = hub && box(hub);
  measured.forEach(({ id, frame, tools }, order) => {
    const main = start ? mainWire(start, frame, order) : "";
    const joined = branches(frame, tools);
    const line = part(svg, id, "main");
    line?.setAttribute("d", main);
    part(svg, id, "tools")?.setAttribute("d", joined.map((b) => b.d).join(""));
    const length = main && line ? line.getTotalLength() : 0;
    const spots = length
      ? Array.from({ length: SAMPLES + 1 }, (_, i) =>
          line!.getPointAtLength((length * i) / SAMPLES),
        )
      : [];
    wires.set(id, { main, tools: joined, spots });
  });
  return wires;
}

/** Lights the whole way from the search box to these tools. */
function light(svg: SVGSVGElement, wires: Map<string, Wire>, paths: string[]) {
  for (const [id, wire] of wires) {
    const lit = wire.tools.filter((tool) => paths.includes(tool.path));
    const d = lit.length ? wire.main + lit.map((t) => t.d).join("") : "";
    const line = part(svg, id, "lit");
    if (line?.getAttribute("d") !== d) line?.setAttribute("d", d);
  }
}

function pulse(svg: SVGSVGElement, wires: Map<string, Wire>, t: number) {
  let order = 0;
  for (const [id, { spots }] of wires) {
    const dots = svg.querySelectorAll(`[data-wire="${id}"] circle`);
    const head = ((t / 3.6 + order++ * 0.37) % 1.35) * SAMPLES;
    dots.forEach((dot, i) => {
      const at = head - i * 1.1;
      const from = spots[Math.floor(at)];
      const to = spots[Math.ceil(at)];
      dot.setAttribute("visibility", from && to ? "visible" : "hidden");
      if (!from || !to) return;
      const k = at % 1;
      dot.setAttribute("cx", mix(from.x, to.x, k).toFixed(1));
      dot.setAttribute("cy", mix(from.y, to.y, k).toFixed(1));
    });
  }
}

/**
 * Joins the `data-hub`, `data-frame` and `data-tool` elements of a board, wherever the layout put them.
 * `watch` tells which tools to keep lit; pointing at a tool lights that one.
 */
export const wire =
  (watch?: (show: (paths: string[]) => void) => () => void) =>
  (board: HTMLElement | null) => {
    const svg = board?.querySelector<SVGSVGElement>("[data-wires]");
    if (!board || !svg) return;
    let wires = measure(board, svg);
    let kept: string[] = [];
    const show = (paths = kept) => light(svg, wires, paths);
    const sizer = new ResizeObserver(() => {
      wires = measure(board, svg);
      show();
    });
    sizer.observe(board);
    for (const child of board.children) sizer.observe(child);

    const stop = new AbortController();
    const point = (e: Event) => {
      const tool = (e.target as Element).closest<HTMLElement>("[data-tool]");
      show(tool ? [tool.dataset.tool!] : kept);
    };
    for (const type of ["pointerover", "focusin"])
      board.addEventListener(type, point, { signal: stop.signal });
    for (const type of ["pointerleave", "focusout"])
      board.addEventListener(type, () => show(), { signal: stop.signal });

    const unwatch = watch?.((paths) => {
      kept = paths;
      show();
    });
    const rest = board.querySelector("[data-hub]")
      ? play(svg, 1.4, (t) => pulse(svg, wires, t))
      : undefined;
    return () => {
      sizer.disconnect();
      stop.abort();
      unwatch?.();
      rest?.();
    };
  };

export const Wires = ({ ids }: { ids?: SectionId[] }) => (
  <svg
    data-wires=""
    aria-hidden
    className="pointer-events-none absolute inset-0 -z-1 size-full overflow-visible"
    fill="none"
    strokeLinecap="round"
  >
    {/* Last one first: where wires share a line, the nearest section gives the colour. */}
    {SECTIONS.filter(({ id }) => !ids || ids.includes(id))
      .toReversed()
      .map(({ id }) => (
        <g key={id} data-wire={id} data-section={id} stroke="var(--accent)">
          <path data-part="tools" strokeOpacity="0.42" />
          <path data-part="main" strokeOpacity="0.5" strokeWidth="1.5" />
          <path data-part="lit" strokeWidth="2.5" />
          {Array.from({ length: TAIL }, (_, i) => (
            <circle
              key={i}
              r={3.4 - i * 0.7}
              fill="var(--accent)"
              fillOpacity={1 - i * 0.22}
              stroke="none"
              visibility="hidden"
            />
          ))}
        </g>
      ))}
  </svg>
);
