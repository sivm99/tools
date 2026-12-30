import { ChevronLeft, ChevronRight, GripVertical, X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { type Pool, useFiles } from "@/stores/files-store";

import { announce } from "./announce";
import { flip } from "./flip";

/** How a `[data-id]` tile behaves while the grid is being sorted. */
export const TILE_CLASS =
  "relative in-data-sorting:transition-[translate] in-data-sorting:duration-200 in-data-sorting:ease-out-quint data-[lifted]:transition-none! data-[lifted=behind]:z-20 data-[lifted=behind]:opacity-80 data-[lifted=front]:z-30 data-[lifted=front]:scale-105 data-[lifted=front]:cursor-grabbing";

const BUTTON =
  "grid h-10 min-w-0 flex-1 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30 [&_svg]:size-[18px]";

export const Grip = ({ label }: { label: string }) => (
  <span
    data-grab
    title={label}
    className={cn(BUTTON, "cursor-grab touch-none active:cursor-grabbing")}
  >
    <GripVertical aria-hidden />
  </span>
);

const listOf = (from: Element) => from.closest<HTMLElement>("[data-sort-list]");

/** A file on the canvas that can be dragged, moved with buttons and removed. */
export function FileTile({
  id,
  pool,
  name,
  at,
  total,
  children,
  details,
}: {
  id: string;
  pool: Pool;
  name: string;
  at: number;
  total: number;
  children: ReactNode;
  details: ReactNode;
}) {
  const { move, remove } = useFiles.getState();
  const moveTo = (from: Element, to: number) => {
    flip(listOf(from), () => move(pool, id, to));
    announce(`${name} is now number ${to + 1} of ${total}`);
  };
  return (
    <li
      data-id={id}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!e.altKey || !step) return;
        e.preventDefault();
        const to = at + step;
        if (to >= 0 && to < total) moveTo(e.currentTarget, to);
      }}
      className={TILE_CLASS}
    >
      <div data-grab="hold" className="cursor-grab select-none">
        {children}
      </div>
      <p className="mt-2 flex items-baseline gap-1.5 px-1">
        <span className="rounded bg-accent px-1 font-mono text-xs font-medium text-accent-ink tabular-nums">
          {at + 1}
        </span>
        <span className="truncate text-sm font-medium" title={name}>
          {name}
        </span>
      </p>
      <p className="min-h-5 px-1 font-mono text-xs text-muted tabular-nums">
        {details}
      </p>
      <div className="flex">
        <button
          type="button"
          aria-label={`Move ${name} earlier`}
          disabled={at === 0}
          className={BUTTON}
          onClick={(e) => moveTo(e.currentTarget, at - 1)}
        >
          <ChevronLeft />
        </button>
        <Grip label="Drag to move" />
        <button
          type="button"
          aria-label={`Move ${name} later`}
          disabled={at === total - 1}
          className={BUTTON}
          onClick={(e) => moveTo(e.currentTarget, at + 1)}
        >
          <ChevronRight />
        </button>
        <button
          type="button"
          aria-label={`Remove ${name}`}
          className={cn(BUTTON, "hover:text-danger")}
          onClick={(e) => {
            flip(listOf(e.currentTarget), () => remove(pool, id));
            announce(`${name} removed`);
          }}
        >
          <X />
        </button>
      </div>
    </li>
  );
}

/** Puts a pool of files in the order the tiles were dropped in. */
export function orderFiles(pool: Pool, ids: string[]) {
  const items = useFiles.getState()[pool];
  const byId = new Map(items.map((item) => [item.id, item]));
  useFiles.getState().set(
    pool,
    ids.flatMap((id) => byId.get(id) ?? []),
  );
}
