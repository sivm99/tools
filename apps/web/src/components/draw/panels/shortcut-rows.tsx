import { isMac } from "@/lib/shortcuts/registry";

import { DRAW_SHORTCUTS } from "../shortcuts";

const capsOf = (keys: string) =>
  keys.length === 1
    ? [keys]
    : keys
        .split("+")
        .map((key) =>
          key === "Mod"
            ? isMac
              ? "⌘"
              : "Ctrl"
            : key === "Shift" && isMac
              ? "⇧"
              : key,
        );

/** Draw's part of the list of shortcuts, shown only on its page. */
export default function DrawShortcutRows() {
  const groups = Map.groupBy(DRAW_SHORTCUTS, (s) => s.group);
  return [...groups].map(([group, rows]) => (
    <section key={group} className="break-inside-avoid pt-4">
      <h3 className="mb-1 text-[13px] font-medium text-accent">{group}</h3>
      <dl>
        {rows.map(({ key, label }) => (
          <div
            key={key + label}
            className="flex min-h-8 items-center justify-between gap-4 text-[15px]"
          >
            <dt>{label}</dt>
            <dd className="keys shrink-0">
              {capsOf(key).map((cap) => (
                <kbd key={cap}>{cap}</kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  ));
}
