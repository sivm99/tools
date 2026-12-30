import type { Drawing, FromServer } from "$/lib/draw";
import { CLOSED } from "$/lib/draw";

import { unsent } from "./edits";
import { type Host, link } from "./link";
import { isOpen, post, spots, spotsMoved, useLive } from "./people";
import { pointAt } from "./presence";
import { receive } from "./receive";

const PING_EVERY = 4000;
/** No answer for this long: the connection is dead, though the browser doesn't know it yet. */
const ANSWER_WITHIN = 6000;
/** A connection that isn't there by then is tried again. */
const OPEN_WITHIN = 10_000;
/** Names this page to the server, so coming back takes over the place it had. */
const self = crypto.randomUUID();
let retryTimer: ReturnType<typeof setTimeout> | undefined;

/** After these there is no point in trying again. */
const ENDED: Record<number, string> = {
  [CLOSED.noDrawing]: "This link doesn't open a shared drawing any more",
  [CLOSED.full]: "Too many people are on this drawing right now",
  [CLOSED.tooMany]: "Too many shared drawings are open. Close another tab.",
  [CLOSED.badMessage]: "This page is out of date. Reload it to draw together.",
};

function connect(id: string, key: string) {
  clearTimeout(retryTimer);
  useLive.setState({ status: "connecting" });
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  const socket = new WebSocket(
    `${scheme}://${location.host}/api/live/drawings/${encodeURIComponent(id)}`,
  );
  Object.assign(link, { room: id, socket, askedAt: Date.now(), joinedAt: 0 });
  socket.addEventListener("open", () => {
    if (link.socket !== socket) return;
    post({ type: "join", key, name: useLive.getState().name, self });
  });
  socket.addEventListener("message", (e) => {
    if (link.socket !== socket) return;
    link.askedAt = 0;
    receive(JSON.parse(e.data as string) as FromServer);
  });
  socket.addEventListener("close", ({ code }) => {
    if (link.socket !== socket) return;
    const why = ENDED[code];
    if (!why) return lose();
    link.socket = null;
    link.host!.leave();
    link.host!.notify(why);
  });
}

/** The connection is gone, whether the browser noticed or not. What was sent stays ours until it is answered. */
function lose() {
  const old = link.socket;
  link.socket = null;
  // closing a dead one can take a minute, and nobody waits for it
  old?.close();
  useLive.setState({ status: "connecting", people: [], following: null });
  spots.clear();
  spotsMoved();
  const wait =
    Math.min(5000, 300 * 2 ** link.tries++) * (0.7 + Math.random() * 0.6);
  clearTimeout(retryTimer);
  retryTimer = setTimeout(retry, wait);
}
function retry() {
  const to = link.host?.room();
  if (link.room && !link.socket && to?.id === link.room)
    connect(link.room, to.key);
}

/** Asks the server if it is there, and gives up on a connection that doesn't answer. */
function check() {
  if (!link.socket) return;
  const waited = link.askedAt === 0 ? 0 : Date.now() - link.askedAt;
  if (waited > (link.joinedAt === 0 ? OPEN_WITHIN : ANSWER_WITHIN))
    return lose();
  if (link.askedAt !== 0 || !isOpen()) return;
  link.askedAt = Date.now();
  post({ type: "ping" });
}

function disconnect() {
  clearTimeout(retryTimer);
  const old = link.socket;
  Object.assign(link, {
    socket: null,
    room: "",
    agreed: null,
    sent: null,
    compared: { doc: null, agreed: null },
    tries: 0,
  });
  old?.close();
  spots.clear();
  useLive.setState({ status: "off", me: null, people: [], following: null });
  spotsMoved();
}

let hosted: Drawing | null = null;
/** Connects or disconnects when the room this browser should be in changed. */
export function syncRoom() {
  const to = link.host?.room();
  if ((to?.id ?? "") === link.room) return;
  disconnect();
  if (!to) return;
  link.agreed = hosted ?? link.host!.base();
  connect(to.id, to.key);
}

/**
 * Opens a room for a drawing that was just stored, so edits made while
 * connecting aren't lost. After `change` the host's `room()` is the new one.
 */
export function hostRoom(doc: Drawing, change: () => void) {
  hosted = doc;
  change();
  syncRoom();
  hosted = null;
}

/** Until the returned function is called; then the room is left, with everything still to send kept. */
export function startLive(host: Host) {
  link.host = host;
  syncRoom();
  const stop = new AbortController();
  const { signal } = stop;
  window.addEventListener(
    "online",
    () => {
      link.tries = 0;
      retry();
    },
    { signal },
  );
  window.addEventListener("offline", () => link.socket && lose(), { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) return pointAt(null);
      // a phone that slept may have lost its connection without being told
      link.tries = 0;
      retry();
      check();
    },
    { signal },
  );
  window.addEventListener(
    "beforeunload",
    (e) => {
      if (link.agreed !== null && (link.sent || unsent().length > 0))
        e.preventDefault();
    },
    { signal },
  );
  const timer = setInterval(check, PING_EVERY / 2);
  return () => {
    clearInterval(timer);
    stop.abort();
    disconnect();
  };
}
