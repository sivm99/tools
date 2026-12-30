import { type ReactNode, useId, useState } from "react";

import { cn } from "@/lib/utils";

/** Closes the popover a button stands in. */
export const closeAround = (el: Element) =>
  el.closest<HTMLElement>("[popover]")?.hidePopover();

/** A button of the toolbar that opens a floating box. */
export function Popover({
  label,
  trigger,
  className = "draw-tool",
  boxClass,
  isOn = false,
  children,
}: {
  label: string;
  trigger: ReactNode;
  className?: string;
  boxClass?: string;
  isOn?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        title={label}
        data-on={isOn || undefined}
        className={className}
      >
        {trigger}
      </button>
      <div
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        onToggle={(e) => setOpen(e.newState === "open")}
        className={cn("draw-popover panel", boxClass)}
      >
        {open && children}
      </div>
    </>
  );
}
