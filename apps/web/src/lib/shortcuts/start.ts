import type { AnyRouter } from "@tanstack/react-router";

import { findTool, sectionOf, SECTIONS } from "@/lib/catalog";
import { showOverlay, toggleOverlay } from "@/stores/search-store";
import { useTheme } from "@/stores/theme-store";

import { createMatcher } from "./match";
import { useSingleKeys } from "./preference";
import { isMac, type ShortcutId } from "./registry";

const TARGETS = {
  run: '[data-shortcut="run"]',
  open: 'input[data-shortcut="open"]',
  save: '[data-shortcut="save"], button:has(.lucide-download), a[download]',
};

/** Presses the first of these on the page that can be pressed. */
function press(target: keyof typeof TARGETS) {
  const found = [
    ...document.querySelectorAll<HTMLElement>(`main :is(${TARGETS[target]})`),
  ].find((el) => !el.matches(":disabled") && el.checkVisibility());
  found?.click();
  return !!found;
}

export function switchTheme() {
  const isDark = document.documentElement.dataset.theme === "dark";
  useTheme.getState().setTheme(isDark ? "light" : "dark");
}

/** The tool `step` places along in the same section, round and round. */
export function neighbour(path: string, step: 1 | -1) {
  const section = sectionOf(path);
  if (!section) return;
  const { tools } = section;
  const at = tools.findIndex((t) => t.path === findTool(path)?.path);
  if (at < 0) return tools.at(step > 0 ? 0 : -1)?.path;
  const next = tools[(at + step + tools.length) % tools.length]!.path;
  return next === tools[at]?.path ? undefined : next;
}

type Runner = () => boolean | void;

function runners(router: AnyRouter): Partial<Record<ShortcutId, Runner>> {
  const go = (to: string | undefined) => {
    if (to) void router.navigate({ to });
    return !!to;
  };
  const beside = (step: 1 | -1) =>
    go(neighbour(router.state.location.pathname, step));
  return {
    search: () => toggleOverlay("command-menu"),
    map: () => showOverlay("tool-map"),
    shortcuts: () => toggleOverlay("shortcuts"),
    theme: switchTheme,
    home: () => go("/"),
    ...Object.fromEntries(
      SECTIONS.map(({ id }) => [`go-${id}`, () => go(`/${id}`)]),
    ),
    previous: () => beside(-1),
    next: () => beside(1),
    open: () => press("open"),
    run: () => press("run"),
    save: () => press("save"),
  };
}

const NOT_TEXT =
  "[type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=file], [type=color]";

const isField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches(
      `input:not(${NOT_TEXT}), textarea, select, [role=textbox], [role=application], [role=application] *`,
    ));

/** The page's one keyboard listener. A shortcut that has nothing to do leaves the key to the browser. */
export function startShortcuts(router: AnyRouter) {
  const match = createMatcher(isMac);
  const run = runners(router);
  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return;
    const found = match(
      {
        key: e.key,
        code: e.code,
        metaKey: e.metaKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        repeat: e.repeat,
        altGraph: e.getModifierState("AltGraph"),
        at: e.timeStamp,
      },
      {
        typing: e.isComposing || isField(e.target),
        dialog: document.querySelector("dialog[open]")?.id ?? null,
        draw: sectionOf(router.state.location.pathname)?.id === "draw",
        singles: useSingleKeys.getState().on,
      },
    );
    if (found && run[found.id]?.() !== false) e.preventDefault();
  });
}
