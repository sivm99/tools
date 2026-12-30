import { type SectionId, SECTIONS } from "@/lib/catalog";
import type { Overlay } from "@/stores/search-store";

const SECTION_KEYS: Record<SectionId, string> = {
  pdf: "p",
  image: "i",
  svg: "s",
  qr: "q",
  links: "l",
  draw: "d",
};

export type ShortcutId =
  | "search"
  | "map"
  | "shortcuts"
  | "theme"
  | "home"
  | `go-${SectionId}`
  | "previous"
  | "next"
  | "open"
  | "run"
  | "save"
  | "move"
  | "enter"
  | "close";

export const GROUPS = ["Anywhere", "Go to", "In a tool", "In search and map"];

export type Shortcut = {
  id: ShortcutId;
  group: (typeof GROUPS)[number];
  label: string;
  /** Any of these: `mod+k` (⌘ or Ctrl), `m`, or `g p` for one key after the other. */
  keys: readonly string[];
  /** Overlays it still works over; everywhere else an open dialog has the keyboard. */
  over?: readonly Overlay[];
  /** Also on the Draw page, where every plain key belongs to Draw. */
  draw?: boolean;
  /** Handled where it happens; listed so people can find it. */
  listed?: boolean;
};

export const SHORTCUTS: readonly Shortcut[] = [
  {
    id: "search",
    group: "Anywhere",
    label: "Search",
    keys: ["mod+k", "/"],
    over: ["command-menu", "tool-map", "shortcuts"],
    draw: true,
  },
  { id: "map", group: "Anywhere", label: "Map of all tools", keys: ["m"] },
  {
    id: "shortcuts",
    group: "Anywhere",
    label: "Shortcuts and guide",
    keys: ["?"],
    over: ["shortcuts"],
  },
  { id: "theme", group: "Anywhere", label: "Light or dark", keys: ["t"] },
  { id: "home", group: "Go to", label: "All tools", keys: ["g h"] },
  ...SECTIONS.map(({ id, name }): Shortcut => ({
    id: `go-${id}`,
    group: "Go to",
    label: name,
    keys: [`g ${SECTION_KEYS[id]}`],
  })),
  {
    id: "previous",
    group: "In a tool",
    label: "Previous tool in the section",
    keys: ["["],
  },
  {
    id: "next",
    group: "In a tool",
    label: "Next tool in the section",
    keys: ["]"],
  },
  { id: "open", group: "In a tool", label: "Choose a file", keys: ["o"] },
  {
    id: "run",
    group: "In a tool",
    label: "Press the main button",
    keys: ["mod+enter"],
  },
  { id: "save", group: "In a tool", label: "Save the result", keys: ["mod+s"] },
  {
    id: "move",
    group: "In search and map",
    label: "Move around",
    keys: ["arrows"],
    listed: true,
  },
  {
    id: "enter",
    group: "In search and map",
    label: "Open",
    keys: ["enter"],
    listed: true,
  },
  {
    id: "close",
    group: "In search and map",
    label: "Close",
    keys: ["escape"],
    listed: true,
  },
];

export const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

const NAMES: Record<string, string> = {
  enter: "Enter",
  escape: "Esc",
  arrows: "← ↑ ↓ →",
};
const capital = (key: string) => NAMES[key] ?? key.toUpperCase();

/** The caps to draw for one of a shortcut's keys: `mod+k` is ⌘ and K, `g p` is G, then P. */
export function capsOf(keys: string, mac = isMac) {
  if (keys.includes(" ")) return keys.split(" ").map(capital);
  return keys
    .split("+")
    .map((key) => (key === "mod" ? (mac ? "⌘" : "Ctrl") : capital(key)));
}

export const shortcut = (id: ShortcutId) => SHORTCUTS.find((s) => s.id === id)!;

/** For `aria-keyshortcuts`. */
export const ariaKeys = (id: ShortcutId, mac = isMac) =>
  shortcut(id)
    .keys.filter((keys) => !keys.includes(" "))
    .map((keys) =>
      keys
        .split("+")
        .map((k) => (k === "mod" ? (mac ? "Meta" : "Control") : capital(k)))
        .join("+"),
    )
    .join(" ");
