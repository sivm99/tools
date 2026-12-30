import { type ComponentProps, type ReactNode, useId } from "react";

import { Help } from "@/components/help/help";
import { cn } from "@/lib/utils";

const Label = ({
  text,
  help,
  htmlFor,
}: {
  text: string;
  help?: string;
  htmlFor?: string;
}) => (
  <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
    <label htmlFor={htmlFor}>{text}</label>
    {help && <Help topic={`/draw#${help}`} label={text} />}
  </span>
);

/** One of a few, the way the tools' own forms show it. */
export function Choice<T extends string>({
  label,
  help,
  options,
  value,
  onChange,
}: {
  label: string;
  help?: string;
  options: readonly { value: T; label: ReactNode; title?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label}>
      <Label text={label} help={help} />
      <div className="flex gap-1 rounded-control border bg-bg p-1">
        {options.map((option) => (
          <label
            key={option.value}
            title={option.title}
            className="relative grid min-h-9 flex-1 cursor-pointer place-items-center rounded-lg px-1 text-center text-sm text-muted transition-colors hover:text-fg has-checked:bg-accent-soft has-checked:font-medium has-checked:text-fg has-checked:shadow-[inset_0_0_0_1px_var(--accent)] has-focus-visible:outline-2 has-focus-visible:outline-accent pointer-coarse:min-h-10"
          >
            <input
              type="radio"
              name={name}
              aria-label={option.title}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}

type FieldProps = {
  label: string;
  help?: string;
  value: string;
  onChange: (value: string) => void;
};

export function TextInput({
  label,
  help,
  onChange,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "onChange">) {
  const id = useId();
  return (
    <div>
      <Label text={label} help={help} htmlFor={id} />
      <input
        {...props}
        id={id}
        autoComplete="off"
        className="control"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function TextArea({
  label,
  help,
  onChange,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"textarea">, "onChange">) {
  const id = useId();
  return (
    <div>
      <Label text={label} help={help} htmlFor={id} />
      <textarea
        {...props}
        id={id}
        className={cn("control min-h-20 [field-sizing:content]", className)}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/** Whole numbers. What is half typed is left alone until it makes sense. */
export function SizeInput({
  label,
  help,
  value,
  onChange,
}: {
  label: string;
  help?: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <Label text={label} help={help} htmlFor={id} />
      <input
        id={id}
        key={value}
        type="number"
        inputMode="numeric"
        min={24}
        max={100_000}
        step={10}
        defaultValue={value}
        className="control"
        onBlur={({ target }) => {
          const next = Math.round(target.valueAsNumber);
          if (next >= 24 && next <= 100_000 && next !== value) onChange(next);
          else target.value = String(value);
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </div>
  );
}
