import {
  ChevronLeft,
  ChevronRight,
  Copy,
  FilePlus2,
  Redo2,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";

import { Help } from "@/components/help/help";
import type { PdfPage } from "@/lib/pdf-preview";
import { plural } from "@/lib/utils";
import type { FileItem } from "@/stores/files-store";

import type { Slot } from "./organize-model";
import { OrganizeTile } from "./organize-tile";
import { tileGrid } from "./page-thumb";
import { useSortable } from "./sortable";
import { IconTool, TextTool } from "./tool-buttons";
import { useOrganize } from "./use-organize";

/** Blank pages take the size of the page before them, as the engine does. */
function sizeAt(slots: Slot[], pages: PdfPage[], at: number): PdfPage {
  const slot = slots[at]!;
  if (slot.page !== null) return pages[slot.page]!;
  const near = [...slots.slice(0, at).reverse(), ...slots.slice(at)].find(
    ({ page }) => page !== null,
  );
  const size = pages[near?.page ?? 0]!;
  return near && near.turn % 180
    ? { width: size.height, height: size.width }
    : size;
}

const atOf = (target: EventTarget) => {
  const tile = (target as Element).closest<HTMLElement>("[data-at]");
  return tile ? Number(tile.dataset.at) : null;
};

export function OrganizeBoard({
  item,
  pages,
  value,
  onChange,
}: {
  item: FileItem;
  pages: PdfPage[];
  value: string;
  onChange: (pages: string) => void;
}) {
  const board = useOrganize(value, pages.length, onChange);
  const { slots, ids, chosen, selected } = board;
  const { ref, glide } = useSortable({
    onOrder: board.reorder,
    group: (id) =>
      selected.has(id) ? ids.filter((other) => selected.has(other)) : [id],
  });
  const isAll = chosen.size === slots.length;

  const onClick = (e: MouseEvent) => {
    const at = atOf(e.target);
    const button = (e.target as Element).closest<HTMLElement>("button");
    if (at === null || !button) return;
    const { act } = button.dataset;
    if (act === "turn") board.turn(new Set([at]), 90);
    else if (act === "remove") glide(() => board.remove(new Set([at])));
    else board.toggle(at, e.shiftKey);
  };

  const shortcut = (e: KeyboardEvent): (() => void) | null => {
    const isCommand = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (isCommand && key === "z")
      return () => glide(e.shiftKey ? board.redo : board.undo);
    if (isCommand && key === "a") return () => board.select(ids);
    if (key === "escape" && chosen.size) return () => board.select([]);
    const at = atOf(e.target);
    if (at === null || isCommand) return null;
    const these = chosen.has(at) ? chosen : new Set([at]);
    if (key === "delete" || key === "backspace")
      return () => glide(() => board.remove(these));
    if (key === "r") return () => board.turn(these, e.shiftKey ? -90 : 90);
    if (e.altKey && key === "arrowleft")
      return () => glide(() => board.shift(these, -1));
    if (e.altKey && key === "arrowright")
      return () => glide(() => board.shift(these, 1));
    return null;
  };

  return (
    <div
      className="flex flex-1 flex-col"
      onKeyDown={(e) => {
        const run = shortcut(e);
        if (!run) return;
        e.preventDefault();
        run();
      }}
    >
      <div className="mb-1 flex flex-wrap items-center gap-1 px-1">
        <div className="mr-auto flex items-center gap-1.5">
          <p className="font-mono text-[13px] text-muted tabular-nums">
            {plural(slots.length, "page")}
            {value && (
              <span className="max-sm:hidden">
                {slots.length === pages.length
                  ? " · changed"
                  : ` · was ${pages.length}`}
              </span>
            )}
          </p>
          <Help topic="/pdf/organize#pages" label="Page order" />
        </div>
        <IconTool
          icon={Undo2}
          name="Undo"
          isOff={!board.canUndo}
          onClick={() => glide(board.undo)}
        />
        <IconTool
          icon={Redo2}
          name="Redo"
          isOff={!board.canRedo}
          onClick={() => glide(board.redo)}
        />
        <TextTool isOff={!value} onClick={() => glide(board.reset)}>
          Start over
        </TextTool>
        <TextTool onClick={() => board.select(isAll ? [] : ids)}>
          {isAll ? "Select none" : "Select all"}
        </TextTool>
      </div>
      <ol
        ref={ref}
        onClick={onClick}
        aria-label="Pages in order"
        {...tileGrid(slots.length, "gap-y-2 pb-4")}
      >
        {slots.map(({ page, turn }, i) => (
          <OrganizeTile
            key={ids[i]}
            id={ids[i]!}
            at={i}
            item={item}
            page={page}
            size={sizeAt(slots, pages, i)}
            turn={turn}
            isSelected={chosen.has(i)}
          />
        ))}
      </ol>
      {chosen.size > 0 && (
        <div
          role="toolbar"
          aria-label="Selected pages"
          className="panel rise sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 mx-auto mt-auto flex max-w-full items-center overflow-x-auto p-1 md:bottom-4"
        >
          <span className="px-2.5 font-mono text-xs text-accent tabular-nums">
            {chosen.size}
          </span>
          <IconTool
            icon={ChevronLeft}
            name="Move earlier"
            onClick={() => glide(() => board.shift(chosen, -1))}
          />
          <IconTool
            icon={ChevronRight}
            name="Move later"
            onClick={() => glide(() => board.shift(chosen, 1))}
          />
          <IconTool
            icon={RotateCcw}
            name="Turn left"
            onClick={() => board.turn(chosen, -90)}
          />
          <IconTool
            icon={RotateCw}
            name="Turn right"
            onClick={() => board.turn(chosen, 90)}
          />
          <IconTool
            icon={Copy}
            name="Repeat"
            onClick={() => glide(() => board.repeat(chosen))}
          />
          <IconTool
            icon={FilePlus2}
            name="Blank page after"
            onClick={() => glide(() => board.addBlank(chosen))}
          />
          <IconTool
            icon={Trash2}
            name="Delete"
            isDanger
            onClick={() => glide(() => board.remove(chosen))}
          />
          <IconTool
            icon={X}
            name="Select none"
            onClick={() => board.select([])}
          />
        </div>
      )}
    </div>
  );
}
