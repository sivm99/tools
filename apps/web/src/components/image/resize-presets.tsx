import { cn } from "@/lib/utils";

export const PRESETS = [
  { name: "Full HD", width: 1920, height: 1080 },
  { name: "Instagram square", width: 1080, height: 1080 },
  { name: "Story", width: 1080, height: 1920 },
  { name: "Passport photo", width: 413, height: 531 },
];

export const Presets = ({
  width,
  height,
  onPick,
}: {
  width: number;
  height: number;
  onPick: (size: { width: number; height: number }) => void;
}) => (
  <fieldset>
    <legend className="mb-1.5 text-sm font-medium">Common sizes</legend>
    <div className="grid grid-cols-2 gap-2">
      {PRESETS.map((preset) => {
        const on = preset.width === width && preset.height === height;
        return (
          <button
            key={preset.name}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(preset)}
            className={cn(
              "min-h-14 rounded-control border bg-bg px-3 py-2 text-left hover:border-accent",
              on && "border-accent bg-accent-soft",
            )}
          >
            <span className="block text-[13px] leading-tight font-medium">
              {preset.name}
            </span>
            <span className="font-mono text-xs text-muted">
              {preset.width} × {preset.height}
            </span>
          </button>
        );
      })}
    </div>
  </fieldset>
);
