import { Link } from "@tanstack/react-router";
import { CornerDownLeft, type LucideIcon } from "lucide-react";
import { memo, type PointerEvent } from "react";

import type { ShortcutId } from "@/lib/shortcuts/registry";
import { cn } from "@/lib/utils";
import { closeOverlay, useSearch } from "@/stores/search-store";
import { useUsed } from "@/stores/used-store";

import { Keys } from "./keys";

export type Entry = {
  id: string;
  title: string;
  about: string;
  words?: string;
  icon: LucideIcon;
  /** Gives the row its colour. */
  section?: string;
  /** A page to open, with the settings it should have. */
  path?: string;
  search?: Record<string, string | number | boolean>;
  /** Or something to do. */
  run?: () => void;
  /** Leaves the search open: the row only changes what is typed. */
  stays?: boolean;
  keys?: ShortcutId;
};

/** Pages count themselves when they open, so that the dock and the home page count too. */
function choose({ id, run, stays }: Entry) {
  if (stays) return run?.();
  if (!id.startsWith("tool:")) useUsed.getState().open(id);
  // Closed first, so focus is back on the page before it moves on.
  closeOverlay();
  run?.();
}

export const Row = memo(function Row({
  entry,
  index,
}: {
  entry: Entry;
  index: number;
}) {
  const active = useSearch((s) => s.at === index);
  const { title, about, icon: Icon, section, path, search, keys } = entry;
  const shared = {
    id: `search-row-${index}`,
    role: "option",
    tabIndex: -1,
    "aria-selected": active,
    "data-section": section,
    onClick: () => choose(entry),
    onPointerMove: (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !active)
        useSearch.getState().point(index);
    },
    className: cn(
      "flex min-h-14 cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-left outline-none select-none active:bg-surface-2",
      active && "md:bg-accent-soft",
    ),
  };
  const content = (
    <>
      <Icon className="size-5 shrink-0 text-accent" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{title}</span>
        <span className="block truncate text-[13px] text-muted">{about}</span>
      </span>
      {keys && <Keys id={keys} className="text-muted" />}
      {active && !keys && (
        <CornerDownLeft
          className="desk-only size-4 shrink-0 text-muted"
          aria-hidden
        />
      )}
    </>
  );
  return path ? (
    <Link {...shared} to={path as "/"} search={search as never}>
      {content}
    </Link>
  ) : (
    // The field keeps the focus: arrows and Enter are handled there.
    <div {...shared}>{content}</div>
  );
});
