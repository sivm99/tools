import { type Block, blockTitle } from "$/lib/draw";

import { cn } from "@/lib/utils";

import { add, addBeside, stopTyping } from "../store/add";
import { editBlock } from "../store/edit";

export const focusAll = (field: HTMLTextAreaElement | null) => {
  field?.focus({ preventScroll: true });
  field?.select();
};

/** The name on a block, typed where it stands. */
export function BlockField({
  block: b,
  editing,
}: {
  block: Block;
  editing: boolean;
}) {
  const oneLine = b.kind === "person" && b.role !== "";
  return (
    <span
      className={cn(
        "relative block text-[15px] leading-5 font-semibold wrap-anywhere",
        b.kind === "block" && "text-center",
      )}
    >
      <span
        className={cn(
          oneLine ? "block truncate" : "line-clamp-2",
          editing && "invisible",
          !b.label && "text-muted",
        )}
      >
        {blockTitle(b)}
      </span>
      {editing && (
        <textarea
          ref={focusAll}
          aria-label="Name"
          maxLength={80}
          rows={1}
          value={b.label}
          placeholder={blockTitle({ ...b, label: "" })}
          onBlur={stopTyping}
          onChange={({ target }) =>
            editBlock(b.id, { label: target.value.replaceAll("\n", " ") })
          }
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (!["Escape", "Enter", "Tab"].includes(e.key)) return;
            e.preventDefault();
            e.stopPropagation();
            stopTyping();
            if (e.key === "Tab" && b.kind !== "note") add(b.kind, b.id);
            if (e.key === "Enter" && e.shiftKey) addBeside(b.id);
          }}
          className="absolute inset-x-0 top-1/2 max-h-10 -translate-y-1/2 resize-none overflow-hidden bg-transparent text-[16px] leading-5 outline-none select-text [field-sizing:content] placeholder:text-muted"
          style={{ font: "inherit", fontSize: 16, textAlign: "inherit" }}
        />
      )}
    </span>
  );
}
