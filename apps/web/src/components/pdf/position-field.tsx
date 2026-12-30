import type { PdfOptions } from "$/lib/tools/pdf";

import { useFieldContext } from "@/components/forms/form-context";
import { HelpLegend } from "@/components/help/help";

type Position = PdfOptions<"page-numbers">["position"];
const SPOTS: { value: Position; name: string }[] = [
  { value: "tl", name: "Top left" },
  { value: "tc", name: "Top middle" },
  { value: "tr", name: "Top right" },
  { value: "bl", name: "Bottom left" },
  { value: "bc", name: "Bottom middle" },
  { value: "br", name: "Bottom right" },
];

/** A little page with six places to tap. */
export function PositionField() {
  const field = useFieldContext<Position>();
  return (
    <fieldset>
      <HelpLegend label="Place" />
      <div className="grid grid-cols-3 gap-y-6 rounded-control border bg-bg p-1">
        {SPOTS.map(({ value, name }) => (
          <label
            key={value}
            title={name}
            className="group relative grid min-h-10 cursor-pointer place-items-center rounded-lg hover:bg-surface-2 has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={field.name}
              aria-label={name}
              checked={field.state.value === value}
              onChange={() => field.handleChange(value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            <span className="h-1.5 w-5 rounded-full bg-muted/50 group-has-checked:bg-accent" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
