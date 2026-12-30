import type { Camera, FromServer, Sample } from "$/lib/draw";

import { type Guest, isBehind, post, type Room, send, tell } from "./room";

/** Pointers that move together travel together, about 30 times a second */
const MOVES_EVERY = 33;
/** Between two sends; a browser that was away for longer catches up from here */
const MOST_SAMPLES = 120;

function sendMoves(room: Room) {
  room.moving = null;
  room.movedAt = performance.now();
  const trails = [...room.moved].map(([g, trail]): [string, Sample[]] => [
    g.id,
    trail,
  ]);
  const all = JSON.stringify({ type: "trails", trails } satisfies FromServer);
  for (const guest of room.people.values()) {
    if (isBehind(guest)) continue;
    if (!room.moved.has(guest)) post(guest.socket, all);
    else if (trails.length > 1)
      send(guest.socket, {
        type: "trails",
        trails: trails.filter(([id]) => id !== guest.id),
      });
  }
  room.moved.clear();
}

/** The first move goes out at once; those right after it share a message */
export function move(room: Room, guest: Guest, trail: Sample[]) {
  guest.at = trail.at(-1)![1];
  const waiting = room.moved.get(guest);
  room.moved.set(
    guest,
    waiting ? [...waiting, ...trail].slice(-MOST_SAMPLES) : trail,
  );
  const wait = room.movedAt + MOVES_EVERY - performance.now();
  if (wait <= 0 && !room.moving) sendMoves(room);
  else room.moving ??= setTimeout(() => sendMoves(room), wait);
}

const followersOf = (room: Room, id: string) =>
  [...room.people.values()].filter((g) => g.following === id);

export function follow(room: Room, guest: Guest, id: string | null) {
  const before = guest.following;
  guest.following =
    id !== guest.id && id !== null && room.people.has(id) ? id : null;
  for (const leader of new Set([before, guest.following])) {
    const to = leader === null ? undefined : room.people.get(leader);
    if (!to) continue;
    const count = followersOf(room, to.id).length;
    // nobody watching means the camera kept here goes stale
    if (count === 0) to.camera = null;
    send(to.socket, { type: "followers", count });
    if (guest.following === to.id && to.camera)
      send(guest.socket, { type: "camera", id: to.id, camera: to.camera });
  }
}

export function moveCamera(room: Room, guest: Guest, camera: Camera) {
  guest.camera = camera;
  for (const other of followersOf(room, guest.id))
    if (!isBehind(other))
      send(other.socket, { type: "camera", id: guest.id, camera });
}

/** Someone who came back may still be followed */
export function countFollowers(room: Room, guest: Guest) {
  const count = followersOf(room, guest.id).length;
  if (count > 0) send(guest.socket, { type: "followers", count });
}

/** Whatever was in the hand of a connection that was replaced is no longer held */
export function dropHand(room: Room, old: Guest) {
  follow(room, old, null);
  room.moved.delete(old);
  if (!old.spot) return;
  const change = { selected: "", carry: null };
  tell(room, { type: "spot", id: old.id, change }, old.id);
}

export function leave(room: Room, guest: Guest) {
  follow(room, guest, null);
  room.people.delete(guest.id);
  room.moved.delete(guest);
  for (const other of followersOf(room, guest.id)) other.following = null;
  tell(room, { type: "left", id: guest.id });
  if (room.people.size > 0 || !room.moving) return;
  clearTimeout(room.moving);
  room.moving = null;
}
