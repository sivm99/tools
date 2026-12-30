import { Link, useLocation } from "@tanstack/react-router";
import {
  Keyboard,
  Map as MapIcon,
  Monitor,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import type { ReactNode } from "react";

import { prepareMap } from "@/components/map/map-dialog";
import { Tip } from "@/components/search/keys";
import { prepareSearch } from "@/components/search/search";
import { sectionOf, SECTIONS } from "@/lib/catalog";
import { ariaKeys, type ShortcutId } from "@/lib/shortcuts/registry";
import { cn } from "@/lib/utils";
import { type Overlay, showOverlay } from "@/stores/search-store";
import { type Theme, useTheme } from "@/stores/theme-store";

import { Mark } from "./mark";

const NEXT: Record<Theme, Theme> = {
  system: "light",
  light: "dark",
  dark: "system",
};
const ICONS = { system: Monitor, light: Sun, dark: Moon };

const square =
  "relative grid size-11 place-items-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-fg md:h-10";
const place =
  "relative flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-control text-[11px] font-medium text-muted transition-colors hover:text-fg md:h-13 md:w-14 md:flex-none";

function ThemeButton() {
  const { theme, setTheme } = useTheme();
  const Icon = ICONS[theme];
  return (
    <button
      type="button"
      onClick={() => setTheme(NEXT[theme])}
      aria-label={`Theme: ${theme}. Change`}
      className={square}
    >
      <Icon className="size-5" />
      <Tip label={`Theme: ${theme}`} id="theme" />
    </button>
  );
}

function OverlayButton({
  opens,
  label,
  keys,
  prepare,
  className = square,
  children,
}: {
  opens: Overlay;
  label: string;
  keys: ShortcutId;
  prepare?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-keyshortcuts={ariaKeys(keys)}
      aria-label={label}
      onClick={() => showOverlay(opens)}
      onPointerEnter={prepare}
      onFocus={prepare}
      className={className}
    >
      {children}
      <Tip label={label} id={keys} />
    </button>
  );
}

const SearchButton = () => (
  <OverlayButton
    opens="command-menu"
    label="Search"
    keys="search"
    prepare={prepareSearch}
  >
    <Search className="size-5" />
  </OverlayButton>
);

/** Sections, search and the map: a floating bar on the left, or along the bottom on a phone. */
export function Dock() {
  const current = sectionOf(useLocation({ select: (l) => l.pathname }));
  return (
    <>
      <header className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] in-data-[section=draw]:hidden md:hidden">
        <Link to="/" className="flex min-h-11 items-center gap-2.5">
          <Mark className="size-8" />
          <span className="font-display text-lg font-semibold">Tools</span>
        </Link>
        <span className="flex">
          <SearchButton />
          <ThemeButton />
        </span>
      </header>

      <nav
        aria-label="Sections"
        className="panel fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex justify-around p-1.5 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-4 md:-translate-y-1/2 md:flex-col md:justify-start md:gap-0.5"
      >
        <Link
          to="/"
          aria-label="All tools"
          className="relative hidden h-13 w-14 place-items-center rounded-control md:grid"
        >
          <Mark className="size-9" />
          <Tip label="All tools" id="home" />
        </Link>
        {SECTIONS.map(({ id, name, icon: Icon }) => (
          <Link
            key={id}
            to={`/${id}` as "/pdf"}
            data-section={id}
            aria-current={current?.id === id ? "page" : undefined}
            className={cn(
              place,
              current?.id === id
                ? "bg-accent-soft text-accent hover:text-accent"
                : "hover:bg-surface-2",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {name}
            <Tip label={name} id={`go-${id}`} />
          </Link>
        ))}
        <OverlayButton
          opens="tool-map"
          label="Map of all tools"
          keys="map"
          prepare={prepareMap}
          className={cn(place, "hover:bg-surface-2 md:hidden")}
        >
          <MapIcon className="size-5" aria-hidden />
          Map
        </OverlayButton>
        <span className="mt-1 hidden flex-col items-center border-t pt-1 md:flex">
          <SearchButton />
          <OverlayButton
            opens="tool-map"
            label="Map of all tools"
            keys="map"
            prepare={prepareMap}
          >
            <MapIcon className="size-5" />
          </OverlayButton>
          <ThemeButton />
          <span className="desk-only">
            <OverlayButton
              opens="shortcuts"
              label="Keyboard shortcuts"
              keys="shortcuts"
            >
              <Keyboard className="size-5" />
            </OverlayButton>
          </span>
        </span>
      </nav>
    </>
  );
}
