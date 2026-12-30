import { useLocation } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Keys } from "@/components/search/keys";
import { ALL_TOOLS } from "@/lib/catalog";
import { rank } from "@/lib/search/rank";
import { closeOverlay, useSearch } from "@/stores/search-store";

import { isWay, nearest } from "./nearest";
import { Sheet } from "./sheet";
import { Tree } from "./tree";

const WIDE = "(width >= 70rem) and (height >= 34rem)";
const watchSize = (tell: () => void) => {
  window.addEventListener("resize", tell);
  return () => window.removeEventListener("resize", tell);
};
const sizeNow = () => `${window.innerWidth}x${window.innerHeight}`;

const ENTRIES = ALL_TOOLS.map(({ path, name, does, words, section }) => ({
  path,
  title: name,
  about: does,
  words: `${words ?? ""} ${section}`,
}));

const nodesOf = (map: ParentNode) => [
  ...map.querySelectorAll<HTMLElement>("[data-node]"),
];

function walk(map: HTMLElement, e: KeyboardEvent) {
  if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  const field = map.querySelector("input")!;
  const nodes = nodesOf(map);
  const lit = nodes.filter((node) => node.dataset.off === "false");
  const first =
    lit.find((node) => node.dataset.node === field.dataset.best) ?? lit[0];

  if (e.target === field) {
    if (e.key === "Enter" && field.value) first?.click();
    else if (e.key === "ArrowDown") first?.focus();
    else return;
    e.preventDefault();
    return;
  }
  if (isWay(e.key)) {
    e.preventDefault();
    const from = nodes.find((node) => node === document.activeElement);
    if (!from) return first?.focus();
    const boxes = lit.map((node) => node.getBoundingClientRect());
    lit[nearest(from.getBoundingClientRect(), boxes, e.key)]?.focus();
  } else if (e.key.length === 1 && e.key !== " ") field.focus();
}

/** Starts at the page underneath, and lets the arrows walk from node to node. */
function attach(map: HTMLElement | null) {
  if (!map) return;
  const dialog = map.closest("dialog") ?? map;
  const start =
    map.querySelector<HTMLElement>('[aria-current="page"]') ?? nodesOf(map)[0];
  start?.focus({ preventScroll: true });
  start?.scrollIntoView({ block: "center" });
  const stop = new AbortController();
  dialog.addEventListener("keydown", (e) => walk(map, e), {
    signal: stop.signal,
  });
  return () => stop.abort();
}

export default function ToolMap() {
  const here = useLocation({
    select: (l) => l.pathname.replace(/(.)\/$/, "$1"),
  });
  const text = useSearch((s) => s.text);
  const type = useSearch((s) => s.type);
  const size = useSyncExternalStore(watchSize, sizeNow);
  const isWide = window.matchMedia(WIDE).matches;
  const fitting = text.trim()
    ? rank(ENTRIES, text, ENTRIES.length).map((e) => e.path)
    : null;
  const shared = { here, lit: fitting };
  return (
    <div ref={attach} className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b bg-surface py-1.5 pr-2 pl-4 md:gap-4">
        <h2 className="shrink-0 font-display text-lg font-semibold">
          <span className="max-md:sr-only">All tools</span>
          <span aria-hidden className="md:hidden">
            Map
          </span>
        </h2>
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-control border bg-bg px-3 focus-within:border-accent md:max-w-sm">
          <Search className="size-4 shrink-0 text-muted" aria-hidden />
          <input
            type="text"
            value={text}
            data-best={fitting?.[0]}
            onChange={(e) => type(e.target.value)}
            placeholder="Find on the map"
            aria-label="Find on the map"
            autoComplete="off"
            autoCapitalize="none"
            enterKeyHint="go"
            spellCheck={false}
            className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted"
          />
        </label>
        <p role="status" className="min-w-0 truncate text-sm text-muted">
          {fitting &&
            (fitting.length ? `${fitting.length} fit` : "Nothing fits")}
        </p>
        <span className="desk-only ml-auto text-xs text-muted">
          <span className="flex items-center gap-2">
            <Keys id="move" /> move <Keys id="enter" /> open <Keys id="close" />{" "}
            close
          </span>
        </span>
        <button
          type="button"
          aria-label="Close the map"
          onClick={closeOverlay}
          className="grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-fg"
        >
          <X className="size-5" aria-hidden />
        </button>
      </header>
      {isWide ? (
        <Sheet key="sheet" size={size} {...shared} />
      ) : (
        <Tree {...shared} />
      )}
    </div>
  );
}
