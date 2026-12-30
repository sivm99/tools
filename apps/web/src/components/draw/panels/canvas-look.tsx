import { Grid3x3 } from "lucide-react";

import {
  PAGE_COLORS,
  type PageColor,
  type Pattern,
  useCanvas,
} from "@/stores/canvas-store";
import { type Theme, useTheme } from "@/stores/theme-store";

import { Choice } from "./fields";
import { Popover } from "./popover";

const NAMES: Record<PageColor, string> = {
  usual: "Usual",
  plain: "White or black",
  warm: "Warm paper",
  green: "Green",
  blue: "Blue",
  rose: "Rose",
};

function CanvasFields() {
  const { pattern, color, glow } = useCanvas();
  const { theme, setTheme } = useTheme();
  return (
    <div className="grid gap-4 p-2">
      <Choice<Theme>
        label="Theme"
        options={[
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
          { value: "system", label: "Automatic" },
        ]}
        value={theme}
        onChange={setTheme}
      />
      <Choice<Pattern>
        label="Canvas"
        help="canvas"
        options={[
          { value: "dots", label: "Dots" },
          { value: "grid", label: "Grid" },
          { value: "lines", label: "Lines" },
          { value: "plain", label: "Empty" },
        ]}
        value={pattern}
        onChange={(next) => useCanvas.setState({ pattern: next })}
      />
      <div role="group" aria-label="Page colour">
        <p className="mb-1 text-sm font-medium">Page colour</p>
        <div className="-mx-1.5 grid grid-cols-6">
          {PAGE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={NAMES[c]}
              aria-pressed={color === c}
              title={NAMES[c]}
              onClick={() => useCanvas.setState({ color: c })}
              className="group grid h-10 place-items-center"
            >
              <span
                data-page={c}
                className="page-chip size-7 rounded-full border border-muted/60 bg-bg ring-accent ring-offset-2 ring-offset-surface transition-[scale] group-hover:scale-110 group-aria-pressed:ring-2"
              />
            </button>
          ))}
        </div>
      </div>
      <Choice<"on" | "off">
        label="Glow at the pointer"
        help="glow"
        options={[
          { value: "on", label: "On" },
          { value: "off", label: "Off" },
        ]}
        value={glow ? "on" : "off"}
        onChange={(next) => useCanvas.setState({ glow: next === "on" })}
      />
    </div>
  );
}

/** How the page looks to you; the drawing itself stays the same for everyone. */
export const CanvasLook = () => (
  <Popover label="Canvas and theme" trigger={<Grid3x3 />} boxClass="w-80">
    <CanvasFields />
  </Popover>
);
