import { X } from "lucide-react";
import type { ReactNode } from "react";

import { pick, useDraw } from "../store/state";
import { useRoomy } from "./use-roomy";

/** Beside the drawing on a wide screen, a sheet over its lower half on a small one. */
export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const roomy = useRoomy();
  const close = () => (roomy ? pick([]) : useDraw.setState({ details: null }));
  return (
    <aside
      aria-label="Details"
      data-float="panel"
      className={
        roomy
          ? "panel absolute top-[4.4rem] right-0 flex max-h-[calc(100%-9rem)] w-[17.5rem] flex-col"
          : "draw-sheet panel rise fixed inset-x-0 bottom-0 z-40 flex max-h-[58dvh] flex-col rounded-b-none pb-[env(safe-area-inset-bottom)]"
      }
    >
      <header className="flex shrink-0 items-center justify-between border-b py-1 pr-1 pl-4">
        <h2 className="truncate font-display font-semibold">{title}</h2>
        <button
          type="button"
          aria-label="Close"
          title="Close"
          onClick={close}
          className="draw-tool"
        >
          <X />
        </button>
      </header>
      <div className="grid min-h-0 gap-4 overflow-y-auto overscroll-contain p-4">
        {children}
      </div>
    </aside>
  );
}
