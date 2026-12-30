import { HelpLegend } from "@/components/help/help";

import { TYPES } from "../content/schema";
import { TYPE_INFO } from "../content/types";
import type { QrForm } from "./form";

/** On a phone the row scrolls, so a bookmarked type may start out of sight. */
const reveal = (label: HTMLLabelElement | null) => {
  const row = label?.parentElement;
  if (row)
    row.scrollLeft =
      label.offsetLeft - (row.clientWidth - label.clientWidth) / 2;
};

export const TypePicker = ({ form }: { form: QrForm }) => (
  <form.AppField name="type">
    {(field) => (
      <fieldset className="-mx-3 min-w-0 sm:mx-0 *:not-last:px-4 sm:*:not-last:px-1">
        <HelpLegend label="What is it for?" />
        <div className="relative flex gap-1.5 overflow-x-auto px-3 py-1 [scrollbar-width:none] sm:flex-wrap sm:px-1">
          {TYPES.map((type) => {
            const { label, icon: Icon } = TYPE_INFO[type];
            const checked = field.state.value === type;
            return (
              <label
                key={type}
                ref={checked ? reveal : undefined}
                className="group relative flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-control border bg-surface px-3 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-fg has-checked:border-accent has-checked:bg-accent has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
              >
                <input
                  type="radio"
                  name="type"
                  checked={checked}
                  onChange={() => field.handleChange(type)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                <Icon className="size-[18px]" aria-hidden />
                {label}
              </label>
            );
          })}
        </div>
      </fieldset>
    )}
  </form.AppField>
);
