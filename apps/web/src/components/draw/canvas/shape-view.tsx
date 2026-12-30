import { hasInside, type Shape } from "$/lib/draw";
import { memo } from "react";

import { cn } from "@/lib/utils";

import { colorOf, onColor, wordsOf } from "../look/colors";
import {
  dashes,
  fillOf,
  inkWidth,
  MARKER,
  shapePath,
  wholeHead,
  wipeArea,
} from "../look/outline";
import { pick } from "../store/state";
import { shapeName } from "./names";
import { NameTag, type Ring } from "./rings";
import { Words } from "./words";

/** How near the pointer has to come to a thin line. */
const GRAB = 22;

/** One shape. The canvas handles every pointer. */
export const ShapeView = memo(function ShapeView({
  shape: s,
  marked = false,
  editing = false,
  gliding = false,
  faded = false,
  draft = false,
  ring,
}: {
  shape: Shape;
  marked?: boolean;
  editing?: boolean;
  /** Someone else may be moving it: close the gaps between the places we hear about. */
  gliding?: boolean;
  faded?: boolean;
  /** Still being drawn. */
  draft?: boolean;
  ring?: Ring | undefined;
}) {
  const inside = hasInside(s.kind);
  const width = inkWidth(s);
  const solid = s.fill === "solid" || s.kind === "sticky";
  const fill = fillOf(s);
  const d = shapePath(s);
  const head = wholeHead(s);
  const free = s.kind === "text";
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a real button swallows pointers meant for the lines inside it
    <div
      role="button"
      tabIndex={draft ? -1 : 0}
      aria-label={`${shapeName(s)}${s.text ? `: ${s.text}` : ""}`}
      aria-pressed={marked}
      data-shape={draft ? undefined : s.id}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || marked) return;
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        pick([s.id]);
      }}
      className={cn(
        "absolute top-0 left-0 outline-offset-4",
        !free && "pointer-events-none",
        gliding && "transition-transform duration-100 ease-linear",
      )}
      style={{
        transform: `translate(${s.x}px, ${s.y}px)`,
        ...(!free && { width: Math.abs(s.w), height: Math.abs(s.h) }),
        opacity: faded ? 0.25 : undefined,
        boxShadow: wipeArea(s, ring !== undefined),
      }}
    >
      {/* not a filter on the svg: moving the page leaves stripes of it behind in Safari */}
      {s.kind === "sticky" && (
        <span className="absolute inset-0 rounded shadow-[0_6px_14px_rgb(0_0_0/0.24)]" />
      )}
      {!free && (
        <svg
          aria-hidden
          className="absolute overflow-visible"
          height={1}
          width={1}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {(marked || ring) && (
            <path
              d={d}
              fill="none"
              opacity={ring ? 1 : 0.4}
              stroke={ring?.color ?? "var(--accent)"}
              strokeWidth={width + 9}
            />
          )}
          <path
            d={d}
            fill={fill}
            opacity={s.kind === "marker" ? MARKER : 1}
            stroke={colorOf(s.color)}
            strokeDasharray={dashes(s)}
            strokeWidth={width}
          />
          {head && (
            <path
              d={head}
              fill="none"
              stroke={colorOf(s.color)}
              strokeWidth={width}
            />
          )}
          <path
            d={d}
            fill="none"
            stroke="transparent"
            strokeWidth={Math.max(GRAB, width)}
            style={{ pointerEvents: fill === "none" ? "stroke" : "all" }}
          />
        </svg>
      )}
      {(free || (inside && (s.text !== "" || editing))) && (
        <Words
          shape={s}
          color={solid && inside ? onColor(s.color) : wordsOf(s.color)}
          editing={editing}
          ring={
            free ? (ring?.color ?? (marked ? "var(--accent)" : null)) : null
          }
        />
      )}
      {ring && <NameTag ring={ring} />}
    </div>
  );
});
