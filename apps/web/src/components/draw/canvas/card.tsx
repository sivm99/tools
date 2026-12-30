import {
  BLOCK,
  type Block,
  blockHeight,
  blockLines,
  blockTitle,
} from "$/lib/draw";
import { Mail, Phone, UserRound } from "lucide-react";
import { memo } from "react";

import { cn } from "@/lib/utils";

import { blockPaint, initials, onBadge } from "../look/colors";
import { pick } from "../store/state";
import { BlockField } from "./block-field";
import { NameTag, type Ring } from "./rings";

const ICONS = { email: Mail, phone: Phone, note: null };
const KIND = { block: "", person: "Person: ", note: "Note: " };

/** One block. The canvas handles every pointer, and `glide.ts` moves it. */
export const Card = memo(function Card({
  block: b,
  marked,
  editing,
  lifted,
  faded,
  ring,
}: {
  block: Block;
  /** Selected, or about to get the block being dragged. */
  marked: boolean;
  editing: boolean;
  lifted: boolean;
  faded: boolean;
  ring: Ring | undefined;
}) {
  const paint = blockPaint(b);
  const person = b.kind === "person";
  const note = b.kind === "note";
  const lines = blockLines(b);
  const outline = ring?.color ?? (marked ? "var(--accent)" : null);
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a real button can't hold the field its words are typed in
    <div
      role="button"
      tabIndex={0}
      aria-label={`${KIND[b.kind]}${blockTitle(b)}`}
      aria-pressed={marked}
      data-block={b.id}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || marked) return;
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        pick([b.id]);
      }}
      // the clear shadow makes Safari wipe the name tag too, see wipeArea
      className={cn(
        "absolute top-0 left-0 origin-top rounded-[14px] border-[1.5px] text-left outline-none",
        note && "rounded-br-none",
        lifted
          ? "z-10 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.5),0_0_0_40px_transparent]"
          : "shadow-[0_1px_2px_rgb(0_0_0/0.12),0_0_0_40px_transparent]",
      )}
      style={{
        width: BLOCK.width,
        height: blockHeight(b),
        background: paint.fill,
        borderColor: outline ?? paint.edge,
        outline: outline
          ? `3px solid color-mix(in oklab, ${outline} 38%, transparent)`
          : undefined,
        filter: faded ? "opacity(0.25)" : undefined,
      }}
    >
      {note && (
        <span
          aria-hidden
          className="absolute -right-[1.5px] -bottom-[1.5px] size-4 rounded-tl-md border-[1.5px]"
          style={{
            borderColor: outline ?? paint.edge,
            background: `linear-gradient(135deg, ${paint.fill} 50%, var(--bg) 50%)`,
          }}
        />
      )}
      {ring && <NameTag ring={ring} />}
      <div
        className={cn(
          "flex h-[65px] items-center gap-2.5",
          person ? "pr-3 pl-3" : note ? "px-3.5" : "justify-center px-3.5",
        )}
      >
        {person && (
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full text-[14px] font-semibold"
            style={{ background: paint.badge, color: onBadge(b) }}
          >
            {initials(b.label) || <UserRound className="size-5" />}
          </span>
        )}
        <span className={cn("min-w-0", person ? "flex-1" : "max-w-full")}>
          <BlockField block={b} editing={editing} />
          {person && b.role && (
            <span className="block truncate text-[13px] leading-[18px] text-muted">
              {b.role}
            </span>
          )}
        </span>
      </div>
      {lines.length > 0 && (
        <div
          className="mx-3.5 border-t pt-[5px] text-[13px] text-muted"
          style={{
            borderColor: `color-mix(in oklab, ${paint.edge} 45%, transparent)`,
          }}
        >
          {lines.map(({ field, text, rows }) => {
            const Icon = ICONS[field];
            return (
              <span
                key={field}
                className={cn(
                  "overflow-hidden leading-[18px]",
                  Icon
                    ? "flex items-center gap-1.5"
                    : "line-clamp-6 wrap-anywhere whitespace-pre-line",
                )}
                style={{ height: rows * BLOCK.line }}
              >
                {Icon && <Icon className="size-3 shrink-0" aria-hidden />}
                {Icon ? <span className="truncate">{text}</span> : text}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
});
