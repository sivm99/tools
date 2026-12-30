import { apply, diff, type Drawing } from "$/lib/draw";

import { roomCopy } from "../live/link";
import { fetchDrawing } from "./remote";
import {
  type DrawFile,
  newFile,
  nothing,
  notify,
  type Saved,
  useDraw,
} from "./state";
import { storedFiles, storeFile } from "./storage";

const { getState: get, setState: set } = useDraw;

// ── keeping it in this browser ──────────────────────────────────────────
let timer: ReturnType<typeof setTimeout> | undefined;
let waiting = false;
let warned = false;

/** With the way back to the room's copy, so nothing drawn offline is lost in a reload. */
function withBack(file: DrawFile): DrawFile {
  const copy = file.saved?.live ? roomCopy(file.saved.id) : null;
  return copy === null ? file : { ...file, back: diff(file.drawing, copy) };
}

export async function flush() {
  clearTimeout(timer);
  if (!waiting) return;
  waiting = false;
  const kept = await storeFile({ ...withBack(get().file), at: Date.now() });
  if (kept || warned) return;
  warned = true;
  notify("This browser isn't keeping drawings. Save it as a file to be safe.");
}
export function keepSoon() {
  waiting = true;
  clearTimeout(timer);
  timer = setTimeout(() => void flush(), 300);
}
export function setFile(file: DrawFile) {
  set({ file });
  keepSoon();
}
/** Holds on to what is known of the room while the page is closed. */
export function settleFile() {
  set({ file: withBack(get().file) });
  void flush();
}
/** The room's copy from before a reload; null when this drawing was never in the room here. */
export function knownCopy(): Drawing | null {
  const { drawing, saved, back } = get().file;
  return saved?.live && back ? apply(drawing, back) : null;
}

// ── opening ─────────────────────────────────────────────────────────────
function show(file: DrawFile, viewing = false) {
  void flush();
  set({
    ...nothing,
    file,
    viewing,
    status: "ready",
    past: [],
    future: [],
    lastEdit: { key: "", at: 0 },
    tool: "select",
    // known from before: it can be drawn on at once, and what is new goes to the room later
    joined: file.saved?.live === true && file.back !== undefined,
  });
}

/** What stands after the # in the address: the key too when it is drawn together. */
const hashOf = (saved: Saved | null) =>
  saved ? (saved.live ? `${saved.id}.${saved.editKey}` : saved.id) : "";
const hashNow = () => location.hash.slice(1);
/**
 * The router's own state stays with the page, or it would take this for a new one. A link typed
 * into the address bar has no state yet, so it gets a name that stays the same.
 */
function setHash(saved: Saved | null) {
  const to = saved ? hashOf(saved) : "";
  if (hashNow() === to) return;
  history.replaceState(
    history.state ?? { pageKey: "draw" },
    "",
    `${location.pathname}${to && `#${to}`}`,
  );
}

/** Opens what the address says: a shared drawing, or the last one made here. */
export async function openFromAddress() {
  const hash = hashNow();
  const { file, status, viewing } = get();
  const [id = "", key] = hash.split(".");
  // coming back from another page of the site
  if (status === "ready" && !viewing && (!id || hash === hashOf(file.saved)))
    return setHash(file.saved);
  await flush();
  const mine = await storedFiles();
  if (hashNow() !== hash) return;
  if (!id) return mine[0] ? openMine(mine[0]) : startNew();
  const own = mine.find((f) => f.saved?.id === id);
  if (key) return joinRoom(id, key, own);
  if (own) return openMine(own);
  set({ status: "loading" });
  try {
    const drawing = await fetchDrawing(id);
    if (hashNow() === hash) show(newFile(drawing), true);
  } catch (error) {
    if (hashNow() !== hash) return;
    set({ status: "failed" });
    notify((error as Error).message);
  }
}
export function openMine(file: DrawFile) {
  show(file);
  setHash(file.saved);
}
export const startNew = () => openMine(newFile());

/** Turns a drawing someone shared into one of your own. */
export function editCopy() {
  openMine(newFile(get().file.drawing));
  keepSoon();
  notify("This copy is yours. The original stays as it is.");
}

/** The link of a drawing was made. It may no longer be the one on screen. */
export async function linkMade(key: string, sent: Drawing, saved: Saved) {
  const { file } = get();
  if (file.key === key) {
    setFile({ ...file, saved, changed: file.drawing !== sent });
    return setHash(saved);
  }
  const left = (await storedFiles()).find((f) => f.key === key);
  if (left) await storeFile({ ...left, saved, changed: false });
}

// ── drawing together ────────────────────────────────────────────────────
/** Opens an invite. The drawing is kept among one's own, so it can be opened again. */
function joinRoom(id: string, editKey: string, own: DrawFile | undefined) {
  const saved = { id, editKey, live: true };
  if (own?.saved?.live) return show(own);
  // changes that never reached the link stay behind as a drawing of their own
  if (own?.changed) void storeFile({ ...own, saved: null });
  const fresh = !own || own.changed;
  show(fresh ? { ...newFile(), saved } : { ...own, saved });
  if (fresh) set({ status: "loading" });
}
/** From now on others can join. The drawing is on the server already. */
export function openRoom(link: Saved) {
  const saved = { ...link, live: true };
  setFile({ ...get().file, saved, changed: false });
  set({ joined: true });
  setHash(saved);
}
/** The room's drawing arrived. */
export function enterRoom(drawing: Drawing) {
  set({ ...nothing, status: "ready", joined: true, past: [], future: [] });
  setFile({ ...get().file, drawing, changed: false });
}
/**
 * Out of the room, with the drawing as it is now as one's own copy. `comeBack`: the shared one stays
 * in My drawings, so it can be opened again.
 */
export function leaveRoom(comeBack: boolean) {
  if (get().status === "loading") return set({ status: "failed" });
  if (comeBack) void flush();
  const { back: _, ...file } = get().file;
  const key = comeBack ? crypto.randomUUID() : file.key;
  set({ joined: false });
  setFile({ ...file, key, saved: null, changed: false });
  setHash(null);
}
