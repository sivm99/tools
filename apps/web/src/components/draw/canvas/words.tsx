import type { Shape } from "$/lib/draw";
import { useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

import { alignOf, FONTS } from "../look/fonts";
import { isHeading, textSize, textWeight } from "../look/outline";
import { stopTyping } from "../store/add";
import { editShape } from "../store/edit";
import { focusAll } from "./block-field";

const ALIGN = {
  left: { textAlign: "left", justifyItems: "start" },
  middle: { textAlign: "center", justifyItems: "center" },
  right: { textAlign: "right", justifyItems: "end" },
} as const;
/** The field is a little wider than the words, for the cursor: on the side they grow to. */
const FIELD = { left: "left-0", middle: "-left-1.5", right: "-left-3" };

/** The words of a shape. The field to type in lies exactly over them, so nothing jumps. */
export function Words({
  shape: s,
  color,
  editing,
  ring,
}: {
  shape: Shape;
  color: string;
  editing: boolean;
  /** The colour around free words that are selected. */
  ring: string | null;
}) {
  const free = s.kind === "text";
  const align = alignOf(s);
  const words = useRef<HTMLSpanElement>(null);

  // how much room the words take is known only on a page, and others need it too
  useLayoutEffect(() => {
    if (!editing || !free) return;
    const { offsetWidth: w, offsetHeight: h } = words.current!;
    if (w !== s.w || h !== s.h) editShape(s.id, { w, h }, "text");
  }, [editing, free, s.id, s.text, s.size, s.font, s.w, s.h]);

  return (
    <span
      className={cn(
        "pointer-events-auto",
        free
          ? "relative block w-max"
          : s.kind === "box"
            ? "absolute inset-x-4 top-3 grid"
            : "absolute inset-2 grid items-center",
        isHeading(s) && "tracking-tight",
      )}
      style={{
        color,
        fontSize: textSize(s.size),
        fontFamily: FONTS[s.font].family,
        fontWeight: textWeight(s),
        ...ALIGN[align],
        lineHeight: 1.25,
      }}
    >
      <span className="relative block max-w-full">
        <span
          ref={words}
          className={cn(
            "block min-h-[1.25em] min-w-[0.6em] rounded-lg",
            free ? "whitespace-pre" : "wrap-anywhere whitespace-pre-wrap",
            editing && "invisible",
          )}
          style={
            ring
              ? {
                  boxShadow: `0 0 0 5px color-mix(in oklab, ${ring} 40%, transparent)`,
                }
              : undefined
          }
        >
          {s.text === "" && free
            ? "Type here"
            : `${s.text}${s.text.endsWith("\n") ? " " : ""}`}
        </span>
        {editing && (
          <textarea
            ref={focusAll}
            aria-label={free ? "Words" : "Words on it"}
            className={cn(
              FIELD[align],
              "absolute inset-y-0 block w-[calc(100%+0.75rem)] resize-none overflow-hidden bg-transparent whitespace-pre-wrap outline-none select-text placeholder:text-inherit placeholder:opacity-50",
            )}
            maxLength={300}
            placeholder={free ? "Type here" : ""}
            rows={1}
            style={{ font: "inherit", textAlign: "inherit", color: "inherit" }}
            value={s.text}
            onBlur={stopTyping}
            onChange={(e) => editShape(s.id, { text: e.target.value }, "text")}
            onKeyDown={(e) => {
              if (
                e.key !== "Escape" &&
                !(e.key === "Enter" && (e.metaKey || e.ctrlKey))
              )
                return;
              e.preventDefault();
              e.stopPropagation();
              stopTyping();
            }}
          />
        )}
      </span>
    </span>
  );
}
