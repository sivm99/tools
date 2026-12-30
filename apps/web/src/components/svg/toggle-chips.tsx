import { useFieldContext } from "@/components/forms/form-context";
import { HelpLegend } from "@/components/help/help";

/** Any number of a few, at least one. */
export function ToggleChips({
  label,
  options,
  format,
}: {
  label: string;
  options: readonly number[];
  format: (n: number) => string;
}) {
  const field = useFieldContext<number[]>();
  const chosen = field.state.value;
  return (
    <fieldset className="min-w-0">
      <HelpLegend label={label} />
      <div className="grid grid-cols-4 gap-1.5">
        {options.map((n) => (
          <label
            key={n}
            className="relative grid min-h-11 cursor-pointer place-items-center rounded-control border bg-bg font-mono text-sm text-muted transition-colors hover:text-fg has-checked:border-accent has-checked:bg-accent-soft has-checked:text-fg has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="checkbox"
              className="absolute inset-0 cursor-pointer opacity-0"
              checked={chosen.includes(n)}
              onChange={({ target }) => {
                const next = target.checked
                  ? [...chosen, n].toSorted((a, b) => a - b)
                  : chosen.filter((v) => v !== n);
                if (next.length) field.handleChange(next);
              }}
            />
            {format(n)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
