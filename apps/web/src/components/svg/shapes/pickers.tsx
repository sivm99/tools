import { memo } from "react";

import { useFieldContext } from "@/components/forms/form-context";
import { HelpLegend } from "@/components/help/help";

import { shapeSvg } from "./draw";
import { SHAPE_KINDS, type ShapeKind, type ShapeSettings } from "./scene";

const NAMES: Record<ShapeKind, string> = {
  blob: "Blob",
  waves: "Waves",
  topo: "Contours",
  dots: "Dots",
  grid: "Grid",
  mesh: "Low-poly",
};

const Thumb = memo(
  ({ kind, from, to }: { kind: ShapeKind; from: string; to: string }) => {
    const settings: ShapeSettings = {
      kind,
      from,
      to,
      seed: 12,
      complexity: kind === "blob" ? 6 : 3,
      contrast: 60,
      layers: 3,
      solid: false,
      paper: "#000000",
      size: "160x100",
      points: "",
    };
    return (
      <img
        src={`data:image/svg+xml,${encodeURIComponent(shapeSvg(settings))}`}
        alt=""
        className="aspect-[8/5] w-full rounded-md object-cover"
      />
    );
  },
);

/** Each kind shown as what it makes, in the colours chosen now. */
export function KindPicker({ from, to }: { from: string; to: string }) {
  const field = useFieldContext<ShapeKind>();
  return (
    <fieldset className="min-w-0">
      <HelpLegend label="Kind of shape" />
      <div className="grid grid-cols-3 gap-1.5">
        {SHAPE_KINDS.map((kind) => (
          <label
            key={kind}
            className="relative grid cursor-pointer gap-1.5 rounded-control border bg-bg p-1.5 text-center text-[13px] text-muted transition-colors hover:text-fg has-checked:border-accent has-checked:bg-accent-soft has-checked:font-medium has-checked:text-fg has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={field.name}
              className="absolute inset-0 cursor-pointer opacity-0"
              checked={field.state.value === kind}
              onChange={() => field.handleChange(kind)}
            />
            <Thumb kind={kind} from={from} to={to} />
            {NAMES[kind]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export type Palette = { name: string; from: string; to: string; paper: string };
const PALETTES: Palette[] = [
  { name: "Dusk", from: "#5b2bd9", to: "#ffb27a", paper: "#120b2e" },
  { name: "Lagoon", from: "#0b4f6c", to: "#7df5d0", paper: "#04141c" },
  { name: "Ember", from: "#7a1230", to: "#ffc247", paper: "#1a070d" },
  { name: "Moss", from: "#1f4d2b", to: "#d8f26e", paper: "#0a140c" },
  { name: "Candy", from: "#ff5fa2", to: "#ffe3b8", paper: "#fff7f0" },
  { name: "Sky", from: "#2f6bff", to: "#cfe6ff", paper: "#f4f9ff" },
  { name: "Ink", from: "#2a2f3a", to: "#c9d1dc", paper: "#f3f1ea" },
];

export const Palettes = ({
  onPick,
}: {
  onPick: (palette: Palette) => void;
}) => (
  <div
    className="flex justify-between gap-1"
    role="group"
    aria-label="Ready-made colours"
  >
    {PALETTES.map((palette) => (
      <button
        key={palette.name}
        type="button"
        title={palette.name}
        aria-label={palette.name}
        onClick={() => onPick(palette)}
        className="grid size-10 place-items-center rounded-full transition-transform hover:scale-110"
      >
        <span
          className="size-8 rounded-full border"
          style={{
            background: `linear-gradient(135deg, ${palette.from} 38%, ${palette.to} 38% 72%, ${palette.paper} 72%)`,
          }}
        />
      </button>
    ))}
  </div>
);
