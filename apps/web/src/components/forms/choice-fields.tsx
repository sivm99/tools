import { type CSSProperties, type ReactNode, useId } from "react";

import { FieldHelp, HelpLegend, type HelpProp } from "@/components/help/help";
import { cn } from "@/lib/utils";

import { FieldShell, type ShellProps } from "./field-shell";
import { useFieldContext } from "./form-context";

export function SliderField({
  label,
  hint,
  className,
  help,
  min,
  max,
  step = 1,
  format = String,
}: ShellProps & {
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
}) {
  const field = useFieldContext<number>();
  const { value } = field.state;
  const fill =
    ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100;
  return (
    <FieldShell
      label={label}
      hint={hint}
      className={className}
      help={help}
      value={format(value)}
    >
      {(a11y) => (
        <input
          {...a11y}
          type="range"
          min={min}
          max={max}
          step={step}
          name={field.name}
          value={value}
          onChange={({ target }) => field.handleChange(target.valueAsNumber)}
          onBlur={field.handleBlur}
          className="ruler"
          style={{ "--fill": `${fill}%` } as CSSProperties}
        />
      )}
    </FieldShell>
  );
}

export type Option<T> = { value: T; label: ReactNode; title?: string };

/** One of a few: native radios, so arrow keys and screen readers just work. */
export function SegmentedField<T extends string | number>({
  label,
  options,
  columns = options.length,
  className,
  help,
}: {
  label: string;
  options: readonly Option<T>[];
  columns?: number;
  className?: string;
  help?: HelpProp;
}) {
  const field = useFieldContext<T>();
  return (
    <fieldset className={cn("min-w-0", className)}>
      <HelpLegend label={label} help={help} />
      <div
        className="grid gap-1 rounded-control border bg-bg p-1"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {options.map((option) => (
          <label
            key={option.value}
            title={option.title}
            className="relative grid min-h-9 cursor-pointer place-items-center rounded-lg px-2 text-center text-sm text-muted transition-colors hover:text-fg has-checked:bg-accent-soft has-checked:font-medium has-checked:text-fg has-checked:shadow-[inset_0_0_0_1px_var(--accent)] has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={field.name}
              className="absolute inset-0 cursor-pointer opacity-0"
              checked={field.state.value === option.value}
              onChange={() => field.handleChange(option.value as never)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SelectField({
  label,
  hint,
  className,
  help,
  options,
}: ShellProps & { options: readonly { value: string; label: string }[] }) {
  const field = useFieldContext<string>();
  return (
    <FieldShell label={label} hint={hint} className={className} help={help}>
      {(a11y) => (
        <select
          {...a11y}
          name={field.name}
          value={field.state.value}
          onChange={({ target }) => field.handleChange(target.value)}
          className="control"
        >
          {options.map(({ value, label: text }) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}

export function SwitchField({
  label,
  hint,
  className,
  help,
}: {
  label: ReactNode;
  hint?: ReactNode;
  className?: string;
  help?: HelpProp;
}) {
  const field = useFieldContext<boolean>();
  const id = useId();
  return (
    <div className={cn("flex min-h-11 items-center", className)}>
      <label
        htmlFor={id}
        className="grid min-h-11 flex-1 cursor-pointer content-center pr-3"
      >
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </label>
      <FieldHelp label={label} help={help} />
      <input
        id={id}
        type="checkbox"
        role="switch"
        name={field.name}
        checked={field.state.value}
        onChange={({ target }) => field.handleChange(target.checked)}
        className="relative ml-3 h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full border bg-bg transition-colors before:absolute before:top-[3px] before:left-[3px] before:size-4 before:rounded-full before:bg-muted before:transition-transform checked:border-accent checked:bg-accent checked:before:translate-x-4 checked:before:bg-accent-ink"
      />
    </div>
  );
}

export function ColorField({ label, hint, className, help }: ShellProps) {
  const field = useFieldContext<string>();
  return (
    <FieldShell
      label={label}
      hint={hint}
      className={className}
      help={help}
      value={field.state.value}
    >
      {(a11y) => (
        <span className="control relative block p-1.5">
          <span
            className="block h-7 rounded-md border"
            style={{ background: field.state.value }}
          />
          <input
            {...a11y}
            type="color"
            name={field.name}
            value={field.state.value}
            onChange={({ target }) => field.handleChange(target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </span>
      )}
    </FieldShell>
  );
}
