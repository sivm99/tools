import {
  DRAW_COLORS,
  type DrawColor,
  hasInside,
  type Shape,
  type Style,
  WORD_FONTS,
} from "$/lib/draw";
import { AlignCenter, AlignLeft, AlignRight, Ban } from "lucide-react";

import { Help } from "@/components/help/help";
import { cn } from "@/lib/utils";

import { colorOf } from "../look/colors";
import { alignOf, FONTS } from "../look/fonts";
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

/** The font of the words and where they stand. */
const WordFields = ({ value, kind }: { value: Style; kind: Shape["kind"] }) => (
  <>
    <Choice
      label="Font"
      help="font"
      options={WORD_FONTS.map((font) => ({
        value: font,
        title: FONTS[font].label,
        label: (
          <span
            className="text-[17px] leading-none font-semibold"
            style={{ fontFamily: FONTS[font].family }}
          >
            Aa
          </span>
        ),
      }))}
      value={value.font}
      onChange={(font) => void setStyle({ font })}
    />
    <Choice
      label="Alignment"
      help="align"
      options={[
        {
          value: "left",
          label: <AlignLeft className="size-[18px]" />,
          title: "Left",
        },
        {
          value: "middle",
          label: <AlignCenter className="size-[18px]" />,
          title: "In the middle",
        },
        {
          value: "right",
          label: <AlignRight className="size-[18px]" />,
          title: "Right",
        },
      ]}
      value={alignOf({ kind, align: value.align })}
      onChange={(align) => void setStyle({ align })}
    />
  </>
);

/** Fill, line, size and words: only what makes a difference for these kinds. */
export function LookFields({
  value,
  kinds,
}: {
  value: Style;
  kinds: readonly Shape["kind"][];
}) {
  const worded = kinds.find((k) => k === "text" || hasInside(k));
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
          onChange={(fill) => void setStyle({ fill })}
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
          onChange={(line) => void setStyle({ line })}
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
          onChange={(size) => void setStyle({ size })}
        />
      )}
      {worded && <WordFields value={value} kind={worded} />}
    </>
  );
}
