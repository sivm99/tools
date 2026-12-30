import { Search as SearchIcon, X } from "lucide-react";
import { lazy } from "react";

import { useSearch } from "@/stores/search-store";

import { Keys } from "./keys";
import { CloseButton, OverlayDialog } from "./overlay";

const importResults = () => import("./results");
const Results = lazy(importResults);
const importShortcuts = () => import("./shortcut-list");
const ShortcutList = lazy(importShortcuts);

/** The list and the help answers load with the first search, or a moment before it. */
export const prepareSearch = () => void importResults().catch(() => null);

const rows = (list: ParentNode) =>
  list.querySelectorAll<HTMLElement>('#search-list [role="option"]');

function choose(e: React.KeyboardEvent<HTMLInputElement>) {
  // Enter that only confirms a word of an input method
  if (e.nativeEvent.isComposing) return;
  const { at, point } = useSearch.getState();
  const all = rows(document);
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (step && all.length) {
    e.preventDefault();
    const next = (at + step + all.length) % all.length;
    point(next);
    all[next]?.scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter") {
    e.preventDefault();
    all[at]?.click();
  }
}

function Field() {
  const text = useSearch((s) => s.text);
  const at = useSearch((s) => s.at);
  const open = useSearch((s) => s.open === "command-menu");
  const type = useSearch((s) => s.type);
  return (
    <div className="flex shrink-0 items-center gap-2 border-b py-2 pr-2 pl-4">
      <SearchIcon className="size-5 shrink-0 text-accent" aria-hidden />
      <input
        id="search-field"
        role="combobox"
        aria-label="Search tools, jobs and help"
        aria-autocomplete="list"
        aria-controls="search-list"
        aria-expanded={open}
        aria-activedescendant={open ? `search-row-${at}` : undefined}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="go"
        maxLength={100}
        placeholder="What do you need to do?"
        spellCheck={false}
        type="text"
        value={text}
        onChange={(e) => type(e.target.value)}
        onKeyDown={choose}
        className="h-11 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-muted"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear"
          onClick={() => {
            type("");
            document.getElementById("search-field")?.focus();
          }}
          className="grid size-11 shrink-0 place-items-center rounded-control text-muted hover:text-fg"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}
      <CloseButton className="min-h-11 shrink-0 rounded-control px-3 text-[15px] font-medium text-accent md:hidden" />
    </div>
  );
}

/** Search and the list of shortcuts. Mounted once, in the shell. */
export const Search = () => (
  <>
    <OverlayDialog
      id="command-menu"
      label="Search"
      className="search-dialog"
      head={<Field />}
    >
      <Results />
      <p
        aria-hidden
        className="desk-only shrink-0 border-t px-4 py-2 text-xs text-muted"
      >
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="keys">
              <kbd>↑ ↓</kbd>
            </span>
            choose
          </span>
          <span className="flex items-center gap-1.5">
            <Keys id="enter" /> open
          </span>
          <span className="flex items-center gap-1.5">
            <Keys id="close" /> close
          </span>
        </span>
      </p>
    </OverlayDialog>
    <OverlayDialog
      id="shortcuts"
      label="Keyboard shortcuts"
      className="search-dialog tall"
    >
      <ShortcutList />
    </OverlayDialog>
  </>
);
