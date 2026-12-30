import { type Shortcut, SHORTCUTS } from "./registry";

/** The part of a KeyboardEvent that matters here. */
export type Press = Pick<
  KeyboardEvent,
  "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "repeat"
> & {
  /** Typed with AltGr, as [ is on many European keyboards. */
  altGraph?: boolean;
  /** Milliseconds, on any clock. */
  at: number;
};

export type Where = {
  /** In a field, or in the middle of a word of an input method. */
  typing: boolean;
  /** The id of the open dialog, empty when it has none. */
  dialog: string | null;
  draw: boolean;
  /** Shortcuts without ⌘ or Ctrl can be turned off. */
  singles: boolean;
};

/** How long after G the next key still counts. */
export const PATIENCE = 1200;
const HELD = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "AltGraph",
  "CapsLock",
]);
const STARTS = new Set(
  SHORTCUTS.flatMap(({ keys }) =>
    keys.flatMap((k) => (k.includes(" ") ? [k.split(" ")[0]!] : [])),
  ),
);

/** On a Hindi or Russian layout the key's place says which letter is meant. */
const keyOf = ({ key, code }: Press) =>
  key.length === 1 && key.charCodeAt(0) > 127 && code.startsWith("Key")
    ? code.slice(3).toLowerCase()
    : key.toLowerCase();

const find = (keys: string) =>
  SHORTCUTS.find((s) => !s.listed && s.keys.includes(keys)) ?? null;

const allowed = (s: Shortcut | null, { dialog, draw }: Where) => {
  if (!s || (draw && !s.draw)) return null;
  return dialog === null || s.over?.some((id) => id === dialog) ? s : null;
};

/** Says which shortcut a key press is, remembering a G that came just before. */
export function createMatcher(mac: boolean) {
  let first = { key: "", at: Number.NEGATIVE_INFINITY };
  return (press: Press, where: Where): Shortcut | null => {
    if (press.repeat || HELD.has(press.key)) return null;
    const waiting = press.at - first.at <= PATIENCE ? first.key : "";
    first = { key: "", at: Number.NEGATIVE_INFINITY };

    const { metaKey, ctrlKey, altKey, shiftKey, altGraph } = press;
    const key = keyOf(press);
    if ((metaKey || ctrlKey) && !altGraph) {
      const mod = mac ? metaKey && !ctrlKey : ctrlKey && !metaKey;
      if (!mod || altKey || shiftKey) return null;
      return allowed(find(`mod+${key}`), where);
    }
    if (altKey && !altGraph) return null;
    if (where.typing || !where.singles || where.draw) return null;
    if (shiftKey && /^\p{L}$/u.test(key)) return null;
    if (waiting) return allowed(find(`${waiting} ${key}`), where);
    if (STARTS.has(key) && where.dialog === null) first = { key, at: press.at };
    return allowed(find(key), where);
  };
}
