import { FieldShell } from "@/components/forms/field-shell";
import { useFieldContext } from "@/components/forms/form-context";

import { formatPages, parseParts } from "./page-spec";
import { useCurrentPdf } from "./pdf-query";

const every = (total: number, start: number) =>
  formatPages(
    Array.from(
      { length: Math.ceil((total - start) / 2) },
      (_, i) => start + i * 2,
    ),
  );

/** Which pages a tool works on, in step with the tiles. Use inside `form.AppField name="pages"`. */
export function PagesField({ label = "Pages" }: { label?: string }) {
  const field = useFieldContext<string>();
  const { total } = useCurrentPdf();
  const { value } = field.state;
  const wrong = total ? parseParts(value, total).error : null;
  const quick = [
    { name: "All", pages: "" },
    { name: "Odd", pages: every(total, 0) },
    { name: "Even", pages: every(total, 1) },
  ];
  return (
    <div>
      <FieldShell
        label={label}
        hint={
          wrong ? (
            <span className="text-danger">{wrong}</span>
          ) : (
            "Type numbers like 1-3, 5 or tap the pages."
          )
        }
      >
        {(a11y) => (
          <input
            {...a11y}
            aria-invalid={a11y["aria-invalid"] || !!wrong}
            autoComplete="off"
            inputMode="text"
            placeholder="All pages"
            name={field.name}
            value={value}
            onChange={({ target }) => field.handleChange(target.value)}
            onBlur={field.handleBlur}
            className="control font-mono"
          />
        )}
      </FieldShell>
      {total > 2 && (
        <div className="mt-2 flex gap-1.5">
          {quick.map(({ name, pages }) => (
            <button
              key={name}
              type="button"
              aria-pressed={value === pages}
              onClick={() => field.handleChange(pages)}
              className="min-h-10 flex-1 rounded-control border text-sm text-muted hover:border-accent hover:text-fg aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-fg"
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
