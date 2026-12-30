import { Link } from "@tanstack/react-router";

import type { Tool } from "@/lib/catalog";

/** A tool at the end of its wire. `data-tool` is where the wire arrives. */
export const ToolNode = ({
  tool: { path, name, does, icon: Icon },
  full,
}: {
  tool: Tool;
  /** With the line about what it does. */
  full?: boolean;
}) => (
  <li>
    <Link
      to={path as "/"}
      data-tool={path}
      className="group flex min-h-11 items-center gap-1.5 rounded-control py-1 pl-[21px] lg:gap-2.5 lg:pr-2 transition-opacity data-[off=true]:opacity-30"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-lg text-accent transition-colors duration-150 group-hover:bg-accent group-hover:text-accent-ink group-focus-visible:bg-accent group-focus-visible:text-accent-ink">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0">
        <span
          className={
            full
              ? "block font-display text-[17px] font-semibold"
              : "block text-[14px] leading-tight font-medium lg:text-[15px]"
          }
        >
          {name}
        </span>
        {full && (
          <span className="block text-[15px] leading-snug text-muted">
            {does}
          </span>
        )}
      </span>
    </Link>
  </li>
);
