import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import type { Tool } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { closeOverlay } from "@/stores/search-store";

type Item = Pick<Tool, "path" | "name" | "icon">;

/** A real link on the map. `data-node` is what the arrow keys walk over. */
export function MapLink({
  item: { path, name, icon: Icon },
  here,
  off,
  strong,
  flip,
  style,
}: {
  item: Item;
  /** The path of the page underneath. */
  here: string;
  off: boolean;
  /** A section rather than a tool. */
  strong?: boolean;
  /** The icon on the right, towards the middle of the map. */
  flip?: boolean;
  style?: CSSProperties;
}) {
  const isHere = here === path;
  return (
    <Link
      to={path as "/"}
      preload={false}
      data-node={path}
      data-off={off}
      aria-current={isHere ? "page" : undefined}
      onClick={closeOverlay}
      style={style}
      className={cn(
        "map-node flex items-center gap-2 rounded-control px-2 text-[14px] leading-tight font-medium outline-none hover:bg-accent-soft",
        style ? "absolute" : "relative min-h-11 text-[15px]",
        strong &&
          "bg-surface font-display text-[17px] font-semibold ring-1 ring-accent",
        strong && style && "justify-center",
        flip && "flex-row-reverse text-right",
      )}
    >
      <Icon className="size-[18px] shrink-0 text-accent" aria-hidden />
      <span className="min-w-0">{name}</span>
      {isHere && (
        <span
          className={cn(
            "rounded-full bg-accent px-2 py-0.5 font-sans text-[11px] leading-none font-semibold whitespace-nowrap text-accent-ink",
            style
              ? cn("absolute -top-2", flip ? "left-1" : "right-1")
              : "ml-auto",
          )}
        >
          You are here
        </span>
      )}
    </Link>
  );
}
