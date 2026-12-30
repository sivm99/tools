import {
  DRAW_COLORS,
  type DrawColor,
  hasInside,
  type Shape,
  type Style,
} from "$/lib/draw";
import { Ban } from "lucide-react";

import { Help } from "@/components/help/help";
import { cn } from "@/lib/utils";

import { colorOf } from "../look/colors";
import { setStyle } from "../store/arrange";
import { Choice } from "./fields";

const nameOf = (c: DrawColor | null) =>
  c === null ? "Usual colour" : c[0]!.toUpperCase() + c.slice(1);

export function Swatches({
  value,
  usual = false,
  className = "grid grid-cols-6",
  onChange,
}: {
  value: DrawColor | null;
  /** Offers going back to the usual colour. */
  usual?: boolean;
  className?: string;
  onChange: (color: DrawColor | null) => void;
}) {
  const all: readonly (DrawColor | null)[] = usual
    ? [null, ...DRAW_COLORS]
    : DRAW_COLORS;
  return (
    <div role="group" aria-label="Colour" className={className}>
      {all.map((c) => (
        <button
          key={nameOf(c)}
          type="button"
          aria-label={nameOf(c)}
          aria-pressed={value === c}
          title={nameOf(c)}
          onClick={() => onChange(c)}
          className="group grid h-10 min-w-10 place-items-center"
        >
          {c === null ? (
            <Ban className="size-6 rounded-full text-muted ring-accent ring-offset-2 ring-offset-surface group-aria-pressed:ring-2" />
          ) : (
            <span
              className="size-6 rounded-full ring-accent ring-offset-2 ring-offset-surface transition-[scale] group-hover:scale-110 group-aria-pressed:ring-2"
              style={{ background: colorOf(c) }}
            />
          )}
        </button>
      ))}
    </div>
  );
}

export const ColorField = (props: Parameters<typeof Swatches>[0]) => (
  <div>
    <p className="mb-0.5 flex items-center gap-1.5 text-sm font-medium">
      Colour <Help topic="/draw#color" label="Colour" />
    </p>
    <Swatches {...props} className={cn("-mx-1.5 grid grid-cols-6")} />
  </div>
);

const Stroke = ({ dash }: { dash?: string }) => (
  <svg viewBox="0 0 34 6" className="h-1.5 w-8" aria-hidden>
    <path
      d="M3 3h28"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeDasharray={dash}
    />
  </svg>
);

/** Fill, line and size: only what makes a difference for these kinds. */
export function LookFields({
  value,
  kinds,
}: {
  value: Style;
  kinds: readonly Shape["kind"][];
}) {
  return (
    <>
      {kinds.some((k) => hasInside(k) && k !== "sticky") && (
        <Choice
          label="Fill"
          help="fill"
          options={[
            { value: "none", label: "None" },
            { value: "light", label: "Light" },
            { value: "solid", label: "Solid" },
          ]}
          value={value.fill}
          onChange={(fill) => setStyle({ fill })}
        />
      )}
      {kinds.some((k) => k !== "text" && k !== "marker") && (
        <Choice
          label="Line"
          help="line"
          options={[
            { value: "solid", label: <Stroke />, title: "Plain" },
            { value: "dashed", label: <Stroke dash="6 6" />, title: "Dashed" },
            { value: "dotted", label: <Stroke dash=".1 5" />, title: "Dotted" },
          ]}
          value={value.line}
          onChange={(line) => setStyle({ line })}
        />
      )}
      {kinds.length > 0 && (
        <Choice
          label="Size"
          help="size"
          options={[
            { value: "s", label: "S" },
            { value: "m", label: "M" },
            { value: "l", label: "L" },
            { value: "xl", label: "XL" },
          ]}
          value={value.size}
          onChange={(size) => setStyle({ size })}
        />
      )}
    </>
  );
}
