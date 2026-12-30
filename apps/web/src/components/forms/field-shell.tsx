import { type ReactNode, useId } from "react";

import { FieldHelp, type HelpProp } from "@/components/help/help";
import { cn } from "@/lib/utils";

import { useFieldError } from "./form-context";

export type ShellProps = {
  label: ReactNode;
  hint?: ReactNode;
  className?: string;
  /** Found by the page and the field's name. A topic id replaces it, `false` hides it. */
  help?: HelpProp;
};

type A11y = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

/** Label, optional value on the right, the control, then its error or hint. */
export function FieldShell({
  label,
  hint,
  className,
  help,
  value,
  children,
}: ShellProps & { value?: ReactNode; children: (a11y: A11y) => ReactNode }) {
  const id = useId();
  const error = useFieldError();
  const note = `${id}-note`;
  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="flex min-w-0 items-center gap-1.5">
          <label htmlFor={id} className="text-sm font-medium">
            {label}
          </label>
          <FieldHelp label={label} help={help} />
        </span>
        {value !== undefined && (
          <output
            htmlFor={id}
            className="font-mono text-[13px] text-muted tabular-nums"
          >
            {value}
          </output>
        )}
      </div>
      {children({
        id,
        "aria-invalid": !!error,
        "aria-describedby": error || hint ? note : undefined,
      })}
      {(error || hint) && (
        <p
          id={note}
          role={error ? "alert" : undefined}
          className={cn(
            "mt-1.5 text-[13px] leading-snug",
            error ? "text-danger" : "text-muted",
          )}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
