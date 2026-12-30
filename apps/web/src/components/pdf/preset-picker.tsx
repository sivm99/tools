type Strength = { dpi: number; quality: number };

const PRESETS: (Strength & { name: string; does: string })[] = [
  { name: "Light", does: "Looks the same", dpi: 200, quality: 82 },
  { name: "Balanced", does: "Good on screen", dpi: 130, quality: 68 },
  { name: "Strong", does: "Smallest file", dpi: 90, quality: 45 },
];

/** Three starting points. The sliders below show what each one means. */
export const PresetPicker = ({
  value,
  onPick,
}: {
  value: Strength;
  onPick: (strength: Strength) => void;
}) => (
  <div role="group" aria-label="How much" className="grid grid-cols-3 gap-2">
    {PRESETS.map(({ name, does, dpi, quality }, i) => (
      <button
        key={name}
        type="button"
        aria-pressed={value.dpi === dpi && value.quality === quality}
        onClick={() => onPick({ dpi, quality })}
        className="grid content-start justify-items-start gap-0.5 rounded-control border bg-bg px-2.5 py-3 text-left hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft"
      >
        <span aria-hidden className="mb-1.5 flex h-5 items-end gap-0.5">
          {[0, 1, 2].map((bar) => (
            <i
              key={bar}
              className={`w-1.5 rounded-sm ${bar < 3 - i ? "bg-accent" : "bg-line"}`}
              style={{ height: `${50 + bar * 25}%` }}
            />
          ))}
        </span>
        <span className="text-sm font-medium">{name}</span>
        <span className="text-xs leading-tight text-muted">{does}</span>
      </button>
    ))}
  </div>
);
