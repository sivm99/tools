import { useLocation } from "@tanstack/react-router";
import { BookOpen, X } from "lucide-react";
import { lazy, Suspense } from "react";

import { Button } from "@/components/ui/button";
import { openHelp } from "@/lib/help";
import { useSingleKeys } from "@/lib/shortcuts/preference";
import { GROUPS, SHORTCUTS } from "@/lib/shortcuts/registry";
import { closeOverlay } from "@/stores/search-store";

import { Keys } from "./keys";

const DrawShortcutRows = lazy(
  () => import("@/components/draw/panels/shortcut-rows"),
);

/** Every shortcut by group, straight from the registry. */
export default function ShortcutList() {
  const { on, turn } = useSingleKeys();
  const isDraw = useLocation({ select: (l) => l.pathname === "/draw" });
  return (
    <>
      <header className="flex shrink-0 items-center justify-between border-b py-2 pr-2 pl-5">
        <h2 className="font-display text-lg font-semibold">
          Keyboard shortcuts
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={closeOverlay}
          className="grid size-11 place-items-center rounded-control text-muted hover:text-fg"
        >
          <X className="size-5" aria-hidden />
        </button>
      </header>
      <div className="min-h-0 gap-x-10 overflow-y-auto overscroll-contain px-5 pt-1 pb-4 md:columns-2">
        {isDraw && (
          <Suspense>
            <DrawShortcutRows />
          </Suspense>
        )}
        {GROUPS.filter(
          (group) =>
            !isDraw || SHORTCUTS.some((s) => s.group === group && s.draw),
        ).map((group) => (
          <section key={group} className="break-inside-avoid pt-4">
            <h3 className="mb-1 text-[13px] font-medium text-accent">
              {group}
            </h3>
            <dl>
              {SHORTCUTS.filter(
                (s) => s.group === group && (!isDraw || s.draw),
              ).map((s) => (
                <div
                  key={s.id}
                  className="flex min-h-8 items-center justify-between gap-4 text-[15px]"
                >
                  <dt>{s.label}</dt>
                  <dd className="flex shrink-0 items-center gap-1.5 text-muted">
                    {s.keys.map((keys, i) => (
                      <span key={keys} className="flex items-center gap-1.5">
                        {i > 0 && <span className="text-xs">or</span>}
                        <Keys id={s.id} at={i} className="text-fg" />
                        <span className="sr-only">
                          {keys.replace("mod", "Command or Control")}
                        </span>
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
        <label className="flex min-h-11 max-w-sm flex-1 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            role="switch"
            checked={on}
            onChange={(e) => turn(e.target.checked)}
            className="size-5 shrink-0 accent-(--accent)"
          />
          <span className="text-[15px] leading-snug">
            Shortcuts of a single key
            <span className="block text-[13px] text-muted">
              Turn them off if you talk to your computer. In Draw, single keys
              pick drawing tools.
            </span>
          </span>
        </label>
        {document.getElementById("guide") && (
          <Button
            onClick={() => {
              closeOverlay();
              openHelp();
            }}
          >
            <BookOpen className="text-accent" aria-hidden />
            Open the guide
          </Button>
        )}
      </footer>
    </>
  );
}
