import type { Camera, Drawing, Op, Sample, Spot } from "$/lib/draw";

/*
 * Working together in a live room. Edits go one batch at a time and stay here until the server has
 * them, through lost connections and reloads. Pointers are only worth something while they are new:
 * they are skipped when the connection is crowded.
 */
export type Host = {
  /** The room this browser should be in right now. */
  room(): { id: string; key: string } | null;
  /** The drawing on screen. */
  doc(): Drawing;
  /** Others changed the drawing, by `ops`. */
  adopt(doc: Drawing, ops: readonly Op[]): void;
  /**
   * What this browser last knew of the room's drawing, kept from before a reload.
   * With it, edits that never reached the room are sent now instead of lost.
   */
  base(): Drawing | null;
  /** The server has our edits: what `roomCopy` gives has changed. */
  agreed(): void;
  /** The room's drawing arrived, with nothing agreed before. */
  enter(doc: Drawing): void;
  /** The room closed for good. */
  leave(): void;
  notify(text: string): void;
  spot(): Spot;
  camera(): Camera | null;
};

export const nobody: Spot = { selected: "", carry: null };

/** What this browser knows of its connection. Only the files beside this one change it. */
export const link = {
  host: null as Host | null,
  socket: null as WebSocket | null,
  /** The room this socket belongs to. */
  room: "",
  /** The server's copy, as far as this browser knows; null until the first welcome. */
  agreed: null as Drawing | null,
  /** Edits on their way. One batch at a time, so the answer always belongs to it. */
  sent: null as { n: number; ops: Op[] } | null,
  tries: 0,
  /** When a question to the server went out; 0 = answered. */
  askedAt: 0,
  joinedAt: 0,

  /** What was last compared, so what leaves the drawing alone costs nothing. */
  compared: { doc: null, agreed: null } as {
    doc: Drawing | null;
    agreed: Drawing | null;
  },
  /** Where this pointer went, for as long as it may have to be told again. */
  hand: [] as Sample[],
  /** The last of `hand` the server has. */
  told: -1,
  spotSent: nobody,
  /** How many people follow this screen: with none, its camera stays here. */
  followers: 0,
  cameraSent: "",
};

/** The server's copy as this browser knows it, if it is in this room. */
export const roomCopy = (id: string) => (link.room === id ? link.agreed : null);
