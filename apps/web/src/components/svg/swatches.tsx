import { Undo2 } from "lucide-react";

import { useFieldContext } from "@/components/forms/form-context";
import { HelpLegend } from "@/components/help/help";
import { plural } from "@/lib/utils";

import { type ColorKey, readSwaps, type Swatch, writeSwaps } from "./recolor";

const nameOf = (key: ColorKey) =>
  key === "current" ? "currentColor" : `#${key}`;

/** Tap a colour to change it. `next` is what it is now, with the hue or one-colour setting applied. */
export function Swatches({
  colors,
  next,
}: {
  colors: Swatch[];
  next: (key: ColorKey) => string | null;
}) {
  const field = useFieldContext<string>();
  const swaps = readSwaps(field.state.value);
  const save = (key: ColorKey, hex: string) =>
    field.handleChange(writeSwaps(new Map(swaps).set(key, hex)));
  const undo = (key: ColorKey) =>
    field.handleChange(
      writeSwaps(new Map([...swaps].filter(([from]) => from !== key))),
    );
  return (
    <fieldset className="min-w-0">
      <HelpLegend label="Colours in this drawing" />
      <ul className="grid gap-1">
        {colors.map(({ key, uses }) => {
          const was = key === "current" ? "000000" : key;
          const now = next(key) ?? was;
          return (
            <li key={key} className="flex items-center gap-1">
              <label className="relative flex min-h-12 flex-1 cursor-pointer items-center gap-3 rounded-control px-2 hover:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:outline-accent">
                <span className="flex h-8 w-16 shrink-0 overflow-hidden rounded-lg border">
                  <span className="flex-1" style={{ background: `#${was}` }} />
                  <span className="flex-1" style={{ background: `#${now}` }} />
                </span>
                <span className="min-w-0 flex-1 truncate font-mono text-[13px]">
                  {now === was ? nameOf(key) : `#${now}`}
                </span>
                <span className="text-[13px] text-muted tabular-nums">
                  {plural(uses, "use")}
                </span>
                <input
                  type="color"
                  aria-label={`Change ${nameOf(key)}`}
                  value={`#${now}`}
                  onChange={({ target }) => save(key, target.value.slice(1))}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </label>
              {swaps.has(key) && (
                <button
                  type="button"
                  aria-label={`Put ${nameOf(key)} back`}
                  onClick={() => undo(key)}
                  className="grid size-11 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-fg"
                >
                  <Undo2 className="size-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
