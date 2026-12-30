import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";

import type { sectionOf } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import "./tool-switcher.css";

const ID = "tool-switcher";

/** The other tools of this section. A popover, because Safari gives a pressed link no focus: a menu that closes on blur is gone before the click. */
export function ToolSwitcher({
  section,
  path,
}: {
  section: NonNullable<ReturnType<typeof sectionOf>>;
  path: string;
}) {
  return (
    <>
      <button
        type="button"
        popoverTarget={ID}
        className="flex min-h-11 items-center gap-2 rounded-control border bg-surface px-3.5 text-sm font-medium hover:border-accent [&:has(+:popover-open)>svg]:rotate-180"
      >
        All {section.name} tools
        <ChevronDown
          className="size-4 text-muted transition-transform"
          aria-hidden
        />
      </button>
      <div
        id={ID}
        popover="auto"
        className="tool-switcher panel bg-surface text-fg open:rise"
      >
        <ul className="grid gap-0.5 sm:grid-cols-2">
          {section.tools.map(({ path: to, name, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to as "/"}
                onClick={() => document.getElementById(ID)?.hidePopover()}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-control px-3 text-sm hover:bg-surface-2",
                  to === path && "bg-accent-soft font-medium",
                )}
              >
                <Icon className="size-[18px] text-accent" aria-hidden />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
