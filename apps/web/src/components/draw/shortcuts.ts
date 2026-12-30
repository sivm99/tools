import { type ToolItem, TOOLS } from "./canvas/tools";

export type DrawShortcut = {
  /** As written on the keys; "Mod" is ⌘ on a Mac and Ctrl elsewhere. */
  key: string;
  label: string;
  group: string;
};

const tools: DrawShortcut[] = Object.values<ToolItem>(TOOLS).flatMap(
  ({ key, label }) =>
    key ? [{ key: key.toUpperCase(), label, group: "Drawing tools" }] : [],
);
const list = (group: string, rows: Record<string, string>): DrawShortcut[] =>
  Object.entries(rows).map(([key, label]) => ({ key, label, group }));

/** What the keys do on /draw, for the list of shortcuts. The keys themselves are in canvas/keys.ts. */
export const DRAW_SHORTCUTS: readonly DrawShortcut[] = [
  ...tools,
  ...list("Drawing a tree", {
    Enter: "Write on the selected block",
    Tab: "Add a block under it",
    "Shift+Enter": "Add one beside it",
  }),
  ...list("Changing things", {
    "Mod+Z": "Undo",
    "Mod+Shift+Z": "Redo",
    "Mod+C": "Copy",
    "Mod+X": "Cut",
    "Mod+V": "Paste",
    "Mod+D": "Duplicate",
    "Mod+A": "Select everything",
    "Shift+Drag": "Select an area",
    Delete: "Remove",
    "Arrow keys": "Move by 10, or by 50 with Shift",
    Escape: "Let go, back to Select",
  }),
  ...list("Moving around", {
    "Space+Drag": "Move the page",
    "Mod+Scroll": "Zoom",
    "+": "Zoom in",
    "-": "Zoom out",
    "0": "Show everything",
    "?": "This list",
  }),
];
