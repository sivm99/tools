import { Link } from "@tanstack/react-router";

import { Mark } from "@/components/shell/mark";
import { findTool, SECTIONS } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { closeOverlay } from "@/stores/search-store";

import { type Box, layoutMap, type MapSection } from "./layout";
import { MapLink } from "./node";

const HEADER = 58;
const MARGIN = 24;

const at = ({ x, y, width, height }: Box) => ({
  left: x,
  top: y,
  width,
  height,
});

type Lit = readonly string[] | null;

const Wires = ({
  section: { id, path, wire, tools },
  here,
  lit,
}: {
  section: MapSection;
  here: string;
  lit: Lit;
}) => {
  const isLit = (path: string) => (lit ? lit.includes(path) : path === here);
  const strong = isLit(path) || tools.some((tool) => isLit(tool.path));
  const line = (path: string, d: string) => (
    <path key={path} d={d} pathLength={1} />
  );
  // Quiet wires fade as one, or the stretches they share would add up.
  return (
    <g data-section={id} stroke="var(--accent)">
      <g opacity={lit ? 0.15 : 0.5} strokeWidth={1.25}>
        {tools.filter((t) => !isLit(t.path)).map((t) => line(t.path, t.wire))}
        {!strong && line(path, wire)}
      </g>
      <g strokeWidth={2.5}>
        {tools.filter((t) => isLit(t.path)).map((t) => line(t.path, t.wire))}
        {strong && line(path, wire)}
      </g>
    </g>
  );
};

/** The map as one drawing: Tools in the middle, sections beside it, tools further out. */
export function Sheet({
  size,
  here,
  lit,
}: {
  /** Of the window, as "1280x720". */
  size: string;
  here: string;
  lit: Lit;
}) {
  const [width = 0, height = 0] = size.split("x").map(Number);
  const map = layoutMap(SECTIONS, {
    width: width - MARGIN * 2,
    height: height - HEADER - MARGIN,
  });
  const isOff = (path: string) => !!lit && !lit.includes(path);
  return (
    <div className="grid min-h-0 flex-1 place-items-center overflow-auto">
      <nav
        aria-label="All tools"
        className="relative"
        style={{ width: map.width, height: map.height }}
      >
        <svg
          aria-hidden
          fill="none"
          strokeLinecap="round"
          className="map-wires pointer-events-none absolute inset-0 size-full"
        >
          {map.sections.map((section) => (
            <Wires key={section.id} section={section} here={here} lit={lit} />
          ))}
        </svg>
        <Link
          to="/"
          data-node="/"
          data-off={!!lit}
          aria-current={here === "/" ? "page" : undefined}
          onClick={closeOverlay}
          style={at(map.hub)}
          className={cn(
            "map-node absolute flex items-center justify-center gap-2.5 rounded-panel bg-surface font-display text-xl font-semibold ring-1 ring-fg/25 outline-none hover:bg-surface-2",
          )}
        >
          <Mark className="size-7" />
          Tools
          {here === "/" && (
            <span className="absolute -top-2.5 rounded-full bg-accent px-2 py-0.5 font-sans text-[11px] leading-none text-accent-ink">
              You are here
            </span>
          )}
        </Link>
        {map.sections.map((section) => {
          const known = SECTIONS.find((s) => s.id === section.id)!;
          return (
            <div key={section.id} data-section={section.id}>
              <MapLink
                item={{ ...known, path: section.path }}
                here={here}
                off={
                  isOff(section.path) &&
                  section.tools.every((t) => isOff(t.path))
                }
                strong
                style={at(section)}
              />
              {section.tools.map((tool) => (
                <MapLink
                  key={tool.path}
                  item={findTool(tool.path)!}
                  here={here}
                  off={isOff(tool.path)}
                  flip={section.side < 0}
                  style={at(tool)}
                />
              ))}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
