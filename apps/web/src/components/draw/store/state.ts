import type { Drawing, Op, ShapeKind, Style } from "$/lib/draw";
import { emptyDrawing } from "$/lib/draw";
import { toast } from "sonner";
import { create } from "zustand";

/** `live`: drawn together with others, over a WebSocket. */
export type Saved = { id: string; editKey: string; live?: boolean };
/** One drawing kept in this browser, and the link it was shared with. */
export type DrawFile = {
  key: string;
  drawing: Drawing;
  saved: Saved | null;
  /** Changed since it was last sent to its link. */
  changed: boolean;
  /**
   * In a room: turns `drawing` back into the room's copy as last known here. What
   * was drawn without a connection is told apart by it, also after a reload.
   */
  back?: Op[];
  /** When it was last worked on. */
  at: number;
};

export type Tool = "select" | "heading" | "eraser" | ShapeKind;

export type DrawState = {
  file: DrawFile;
  /** Opened from someone else's link: look, don't touch. */
  viewing: boolean;
  /** `failed`: the link in the address bar could not be opened. */
  status: "ready" | "loading" | "failed";
  past: Drawing[];
  future: Drawing[];
  /** Same key in quick succession (typing a name) is one undo step. */
  lastEdit: { key: string; at: number };
  /** The one block or shape its panel is about. */
  selected: string | null;
  /** Two or more picked together; `selected` is empty then. */
  picked: string[];
  tool: Tool;
  /** How the next shape will look. */
  style: Style;
  /** The block or shape whose words are being typed. */
  editing: string | null;
  /** The room's drawing has arrived, so it can be changed. */
  joined: boolean;
  /** The block or shape waiting for a tap on its new place. */
  moving: string | null;
  /** On a small screen the details cover the drawing, so they open only when asked for. */
  details: string | null;
};

export const newId = () => crypto.randomUUID().slice(0, 8);
export const newFile = (drawing: Drawing = emptyDrawing()): DrawFile => ({
  key: crypto.randomUUID(),
  drawing,
  saved: null,
  changed: false,
  at: Date.now(),
});

export const useDraw = create<DrawState>()(() => ({
  file: newFile(),
  viewing: false,
  status: "loading",
  past: [],
  future: [],
  lastEdit: { key: "", at: 0 },
  selected: null,
  picked: [],
  tool: "select",
  style: {
    color: "ink",
    fill: "none",
    line: "solid",
    size: "m",
    font: "sans",
    align: null,
  },
  editing: null,
  joined: false,
  moving: null,
  details: null,
}));

export const drawingNow = () => useDraw.getState().file.drawing;

/** One message at a time: a new one takes the place of the last. */
export const notify = (text: string) => void toast(text, { id: "draw" });

export const nothing = {
  selected: null,
  picked: [],
  editing: null,
  moving: null,
  details: null,
};
/** Selects these and nothing else. */
export function pick(ids: readonly string[]) {
  useDraw.setState({
    ...nothing,
    ...(ids.length === 1 ? { selected: ids[0]! } : { picked: [...ids] }),
  });
}
export const pickedIds = (
  {
    selected,
    picked,
  }: Pick<DrawState, "selected" | "picked"> = useDraw.getState(),
) => (selected === null ? picked : [selected]);

export const setTool = (tool: Tool) => useDraw.setState({ ...nothing, tool });

/** What is still there after others, or an undo, changed the drawing. */
export function stillThere({ blocks, shapes }: Drawing) {
  const ids = new Set([...blocks, ...shapes].map((x) => x.id));
  const s = useDraw.getState();
  const has = (id: string | null) => (id !== null && ids.has(id) ? id : null);
  return {
    selected: has(s.selected),
    picked: s.picked.filter((id) => ids.has(id)),
    editing: has(s.editing),
    moving: has(s.moving),
  };
}
