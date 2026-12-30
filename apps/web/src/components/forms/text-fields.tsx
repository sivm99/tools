import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { FieldShell, type ShellProps } from "./field-shell";
import { useFieldContext } from "./form-context";

type Native<T extends "input" | "textarea"> = Omit<
  ComponentProps<T>,
  "value" | "onChange" | "onBlur" | "name" | "id" | "className"
>;

export function TextField({
  label,
  hint,
  className,
  help,
  transform,
  mono,
  ...props
}: ShellProps &
  Native<"input"> & {
    transform?: (value: string) => string;
    mono?: boolean;
  }) {
  const field = useFieldContext<string>();
  return (
    <FieldShell label={label} hint={hint} className={className} help={help}>
      {(a11y) => (
        <input
          autoComplete="off"
          {...props}
          {...a11y}
          name={field.name}
          value={field.state.value}
          onChange={({ target }) =>
            field.handleChange(transform?.(target.value) ?? target.value)
          }
          onBlur={field.handleBlur}
          className={cn("control", mono && "font-mono")}
        />
      )}
    </FieldShell>
  );
}

export function TextareaField({
  label,
  hint,
  className,
  help,
  mono,
  ...props
}: ShellProps & Native<"textarea"> & { mono?: boolean }) {
  const field = useFieldContext<string>();
  return (
    <FieldShell label={label} hint={hint} className={className} help={help}>
      {(a11y) => (
        <textarea
          rows={3}
          {...props}
          {...a11y}
          name={field.name}
          value={field.state.value}
          onChange={({ target }) => field.handleChange(target.value)}
          onBlur={field.handleBlur}
          className={cn(
            "control field-sizing-content max-h-72",
            mono && "font-mono",
          )}
        />
      )}
    </FieldShell>
  );
}

/** An empty box is 0, which every tool reads as "not set". */
export function NumberField({
  label,
  hint,
  className,
  help,
  unit,
  placeholder = "auto",
  ...props
}: ShellProps & Native<"input"> & { unit?: string }) {
  const field = useFieldContext<number>();
  return (
    <FieldShell label={label} hint={hint} className={className} help={help}>
      {(a11y) => (
        <div className="relative">
          <input
            inputMode="numeric"
            autoComplete="off"
            placeholder={placeholder}
            {...props}
            {...a11y}
            name={field.name}
            value={field.state.value || ""}
            onChange={({ target }) =>
              field.handleChange(
                Number(target.value.replace(/\D/g, "").slice(0, 6)),
              )
            }
            onBlur={field.handleBlur}
            className={cn("control font-mono", unit && "pr-11")}
          />
          {unit && (
            <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center font-mono text-[13px] text-muted">
              {unit}
            </span>
          )}
        </div>
      )}
    </FieldShell>
  );
}

export function PasswordField({
  label,
  hint,
  className,
  help,
  ...props
}: ShellProps & Native<"input">) {
  const field = useFieldContext<string>();
  return (
    <FieldShell label={label} hint={hint} className={className} help={help}>
      {(a11y) => (
        <input
          autoComplete="new-password"
          {...props}
          {...a11y}
          type="password"
          name={field.name}
          value={field.state.value}
          onChange={({ target }) => field.handleChange(target.value)}
          onBlur={field.handleBlur}
          className="control"
        />
      )}
    </FieldShell>
  );
}
