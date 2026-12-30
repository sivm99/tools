import type {
  At,
  Camera,
  Drawing,
  FromServer,
  Person,
  Sample,
  Spot,
} from "$/lib/draw";

/** Shorter messages aren't worth compressing */
const COMPRESS_FROM = 512;
/** A browser this far behind misses pointer moves until it catches up */
const BEHIND = 256 * 1024;

type Timer = ReturnType<typeof setTimeout>;
export type Socket = {
  send(data: string, compress?: boolean): unknown;
  close(code?: number, reason?: string): void;
  /** Doesn't wait for an answer from a browser that is gone */
  terminate(): void;
  /** Bun has it; Elysia's type for the socket leaves it out */
  getBufferedAmount?(): number;
};
export type Guest = Person & {
  socket: Socket;
  /** Names the page they have open; never told to anyone */
  self: string | null;
  at: At | null;
  spot: Spot | null;
  camera: Camera | null;
  following: string | null;
};
export type Room = {
  id: string;
  doc: Drawing;
  /** At most this many bytes as JSON: every edit adds its own length, and it is measured when full */
  size: number;
  /** By their id in this room, which is short: it goes out with every move */
  people: Map<string, Guest>;
  nextId: number;
  /** What pointers did since the last send */
  moved: Map<Guest, Sample[]>;
  moving: Timer | null;
  movedAt: number;
  saving: Timer | null;
};

export const sizeOf = (value: unknown) =>
  Buffer.byteLength(JSON.stringify(value));

export const newRoom = (id: string, doc: Drawing): Room => ({
  id,
  doc,
  size: sizeOf(doc),
  people: new Map(),
  nextId: 1,
  moved: new Map(),
  moving: null,
  movedAt: 0,
  saving: null,
});

export const post = (to: Socket, text: string) =>
  to.send(text, text.length >= COMPRESS_FROM);
export const send = (to: Socket, message: FromServer) =>
  post(to, JSON.stringify(message));
export const isBehind = (guest: Guest) =>
  (guest.socket.getBufferedAmount?.() ?? 0) > BEHIND;

export function tell(room: Room, message: FromServer, except?: string) {
  const text = JSON.stringify(message);
  for (const guest of room.people.values())
    if (guest.id !== except) post(guest.socket, text);
}
