import { useFieldContext } from "@/components/forms/form-context";
import { HelpLegend } from "@/components/help/help";

const FORMATS = [
  {
    value: "webp",
    name: "WebP",
    good: "Smallest. For websites and most apps.",
  },
  {
    value: "jpeg",
    name: "JPEG",
    good: "Photos. Every form and printer takes it.",
  },
  {
    value: "png",
    name: "PNG",
    good: "Logos and screenshots. Sharp, keeps clear parts.",
  },
] as const;

export function FormatCards() {
  const field = useFieldContext<string>();
  return (
    <fieldset className="grid gap-2">
      <HelpLegend label="Save as" />
      {FORMATS.map(({ value, name, good }) => (
        <label
          key={value}
          className="relative grid cursor-pointer grid-cols-[4rem_1fr] items-center gap-3 rounded-control border bg-bg p-3 transition-colors hover:border-accent has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name={field.name}
            className="absolute inset-0 cursor-pointer opacity-0"
            checked={field.state.value === value}
            onChange={() => field.handleChange(value)}
          />
          <span className="font-display text-lg font-semibold">{name}</span>
          <span className="text-[13px] leading-snug text-muted">{good}</span>
        </label>
      ))}
    </fieldset>
  );
}
