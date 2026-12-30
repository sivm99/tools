import {
  apply,
  CLOSED,
  diff,
  type Drawing,
  DRAWING_LIMITS,
  type FromBrowser,
  type Op,
  type Person,
} from "$/lib/draw";

import { Budget } from "./budget";
import { read, settle } from "./incoming";
import {
  countFollowers,
  dropHand,
  follow,
  leave,
  move,
  moveCamera,
} from "./presence";
import {
  type Guest,
  newRoom,
  type Room,
  send,
  sizeOf,
  type Socket,
  tell,
} from "./room";
import type { Shelf } from "./shelf";

const SAVE_EVERY = 1000;
const JOIN_WITHIN = 10_000;
const MOST_PEOPLE = 50;
const MOST_ROOMS = 300;
/** Tabs, and people behind one address */
export const MOST_CONNECTIONS = 30;
const MOST_REMEMBERED = 20_000;
/** An edit is checked with the whole drawing around it, so it costs more than a pointer move */
const EDIT_COST = 4;
/** The standard code for "come back later": the browser tries again by itself */
const BUSY = 1013;

type Connection = {
  socket: Socket;
  docId: string;
  visitor: string;
  budget: Budget;
  room: Room | null;
  guest: Guest | null;
  hurry: ReturnType<typeof setTimeout>;
};

/**
 * Live rooms: one per drawing somebody has open for working together. The room keeps it in memory,
 * applies edits in the order they arrive, and saves at most once a second.
 */
export class Rooms {
  #shelf: Shelf;
  #rooms = new Map<string, Room>();
  #connections = new Map<string, Connection>();
  /**
   * The last edit that arrived from each page. It outlives the room: someone who drew alone and lost
   * the connection would otherwise send an edit again that is already in.
   */
  #done = new Map<string, number>();

  constructor(shelf: Shelf) {
    this.#shelf = shelf;
  }

  /** The drawing as it is right now, if people are working on it */
  doc(docId: string) {
    return this.#rooms.get(docId)?.doc;
  }

  /** False when nobody has it open */
  replace(docId: string, doc: Drawing) {
    const room = this.#rooms.get(docId);
    if (!room) return false;
    tell(room, { type: "edit", ops: diff(room.doc, doc) });
    room.doc = doc;
    room.size = sizeOf(doc);
    this.#saveSoon(room);
    return true;
  }

  open(id: string, docId: string, visitor: string, socket: Socket) {
    const theirs = this.#connections
      .values()
      .filter((c) => c.visitor === visitor);
    if ([...theirs].length >= MOST_CONNECTIONS)
      return socket.close(CLOSED.tooMany, "Too many drawings open");
    const hurry = setTimeout(
      () => socket.close(CLOSED.badMessage, "No join"),
      JOIN_WITHIN,
    );
    this.#connections.set(id, {
      socket,
      docId,
      visitor,
      budget: new Budget(),
      room: null,
      guest: null,
      hurry,
    });
  }

  message(id: string, raw: string) {
    const at = this.#connections.get(id);
    if (!at) return;
    if (!at.budget.spend(1, raw.length)) return this.#tooFast(id, at);
    const { message, type } = read(raw);
    const { room, guest } = at;
    if (!message) {
      // a page from before an update may say things this server no longer knows, and closing
      // would make the browser come back and say it again, for ever
      if (guest && type === "edit") return send(at.socket, { type: "refused" });
      if (guest && typeof type === "string") return;
      return at.socket.close(CLOSED.badMessage, "Unknown message");
    }
    if (!room || !guest) {
      if (message.type === "join")
        this.#join(at, message.key, message.name, message.self ?? null);
      return;
    }
    if (message.type === "edit") {
      if (!at.budget.spend(EDIT_COST, room.size / 8))
        return this.#tooFast(id, at);
      return this.#edit(room, guest, message.ops, message.n);
    }
    this.#hear(room, guest, message);
  }

  close(id: string) {
    const at = this.#connections.get(id);
    if (!at) return;
    clearTimeout(at.hurry);
    this.#connections.delete(id);
    const { room, guest } = at;
    if (!room || !guest) return;
    leave(room, guest);
    if (room.people.size === 0) this.#save(room);
    this.#dropIfEmpty(room);
  }

  /** Before the server stops, so a deploy loses nothing */
  saveAll() {
    for (const room of this.#rooms.values()) this.#save(room);
  }

  #hear(room: Room, guest: Guest, message: FromBrowser) {
    switch (message.type) {
      case "ping":
        send(guest.socket, { type: "pong" });
        break;
      case "trail":
        move(room, guest, message.trail);
        break;
      case "spot": {
        const { change } = message;
        guest.spot = { selected: "", carry: null, ...guest.spot, ...change };
        tell(room, { type: "spot", id: guest.id, change }, guest.id);
        break;
      }
      case "camera":
        moveCamera(room, guest, message.camera);
        break;
      case "follow":
        follow(room, guest, message.id);
        break;
      case "name": {
        guest.name = message.name;
        const person = { id: guest.id, name: guest.name, color: guest.color };
        tell(room, { type: "person", person }, guest.id);
        break;
      }
    }
  }

  #join(at: Connection, key: string, name: string, self: string | null) {
    const { docId, socket } = at;
    if (!this.#shelf.mayEdit(docId, key))
      return socket.close(CLOSED.noDrawing, "No such link or key");
    let room = this.#rooms.get(docId);
    if (!room) {
      if (this.#rooms.size >= MOST_ROOMS)
        return socket.close(BUSY, "Too many rooms are open");
      room = newRoom(docId, this.#shelf.get(docId)!.doc);
      this.#rooms.set(docId, room);
    }
    const others = [...room.people.values()];
    // the same page again: its old connection died without a word, so nobody sees them twice
    const old = self === null ? undefined : others.find((g) => g.self === self);
    if (!old && others.length >= MOST_PEOPLE)
      return socket.close(CLOSED.full, "The room is full");
    clearTimeout(at.hurry);
    const used = new Set(others.map((p) => p.color));
    let color = 0;
    while (used.has(color)) color++;
    const you: Person = old
      ? { id: old.id, name, color: old.color }
      : { id: (room.nextId++).toString(36), name, color };
    if (old) this.#letGo(room, old);
    send(socket, {
      type: "welcome",
      doc: room.doc,
      you,
      people: others
        .filter((p) => p !== old)
        .map(({ id, name, color, at, spot }) => ({
          id,
          name,
          color,
          at,
          spot,
        })),
      done: (self !== null && this.#done.get(`${docId} ${self}`)) || 0,
    });
    const nothing = { at: null, spot: null, camera: null, following: null };
    const guest: Guest = { ...you, socket, self, ...nothing };
    room.people.set(you.id, guest);
    at.room = room;
    at.guest = guest;
    tell(room, { type: "person", person: you, here: true }, you.id);
    countFollowers(room, guest);
  }

  #letGo(room: Room, old: Guest) {
    for (const at of this.#connections.values())
      if (at.guest === old) at.room = at.guest = null;
    dropHand(room, old);
    old.socket.terminate();
  }

  #edit(room: Room, guest: Guest, ops: Op[], n?: number) {
    if (guest.self !== null && n !== undefined)
      this.#remember(`${room.id} ${guest.self}`, n);
    const wanted = apply(room.doc, ops);
    const clean = settle(wanted);
    if (!clean) return send(guest.socket, { type: "refused" });
    // it drops fields it doesn't know and settles clashes
    const fix = diff(wanted, clean);
    const done = fix.length === 0 ? ops : diff(room.doc, clean);
    let size = room.size + sizeOf(done);
    if (size > DRAWING_LIMITS.bytes) {
      size = sizeOf(clean);
      if (size > DRAWING_LIMITS.bytes && size > sizeOf(room.doc))
        return send(guest.socket, { type: "refused", tooBig: true });
    }
    tell(room, { type: "edit", ops: done }, guest.id);
    room.doc = fix.length === 0 ? wanted : clean;
    room.size = size;
    send(guest.socket, { type: "accepted", fix });
    this.#saveSoon(room);
  }

  /** The newest go last, so the ones dropped are the longest silent */
  #remember(page: string, n: number) {
    this.#done.delete(page);
    this.#done.set(page, n);
    if (this.#done.size > MOST_REMEMBERED)
      this.#done.delete(this.#done.keys().next().value!);
  }

  #tooFast(id: string, { socket }: Connection) {
    // what is still on its way from it is no longer read
    this.close(id);
    socket.close(CLOSED.tooFast, "Too many messages");
  }

  #save(room: Room) {
    if (!room.saving) return;
    clearTimeout(room.saving);
    room.saving = null;
    try {
      this.#shelf.write(room.id, room.doc);
    } catch (error) {
      console.error("Saving a drawing failed, trying again", error);
      this.#saveSoon(room);
    }
  }

  #saveSoon(room: Room) {
    room.saving ??= setTimeout(() => {
      this.#save(room);
      this.#dropIfEmpty(room);
    }, SAVE_EVERY);
  }

  #dropIfEmpty(room: Room) {
    if (room.people.size === 0 && !room.saving) this.#rooms.delete(room.id);
  }
}
