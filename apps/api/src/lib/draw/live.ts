import { z } from "zod";

import { type Drawing, zStyle } from "./drawing";
import { type Op, zOps } from "./sync";

/*
 * What browsers and the server say to each other in a live room. The server's
 * copy decides: it applies changes in the order they arrive and tells everyone.
 * Only what changed travels, and every screen works out the drawing itself.
 */
export const NAME_LENGTH = 24;
const zName = z.string().max(60);
const zNear = z.number().min(-1e7).max(1e7);

// ── presence: where people are and what they hold ──
/**
 * A place on the page. The name in front is always empty: every screen shows the same page, so
 * nothing has to be measured from a block.
 */
const zAt = z.tuple([zName, zNear, zNear]);
export type At = z.infer<typeof zAt>;
/**
 * Where a pointer was, and when by the clock of its own browser; null once it left the canvas.
 * Others play these back a moment later, so they see the movement itself and not the jumps
 * between messages.
 */
const zSample = z.tuple([z.number().int().min(0).max(1e12), zAt.nullable()]);
export type Sample = z.infer<typeof zSample>;
export const zTrail = z.array(zSample).min(1).max(120);
/** The middle of someone's screen, and how much of the drawing they see */
const zCamera = z.tuple([
  zName,
  zNear,
  zNear,
  z.number().positive().max(1e6),
  z.number().positive().max(1e6),
]);
export type Camera = z.infer<typeof zCamera>;
const zSpot = z.object({
  selected: zName,
  /** What they are dragging: its name, its id if it is a block of the drawing, and the block under it */
  carry: z
    .object({
      label: z.string().max(80),
      block: zName.nullable(),
      over: z.string().max(80).nullable(),
      /** Where the pointer took hold of it. With the pointer that says where it is now. */
      from: z.tuple([zNear, zNear]).optional(),
      /** When a line or shape was begun, on the clock of the trail, and how it will look */
      since: z.number().int().min(0).max(1e12).optional(),
      style: zStyle.optional(),
    })
    .nullable(),
});
export type Spot = z.infer<typeof zSpot>;

const zPersonName = z.string().trim().min(1).max(NAME_LENGTH);
export const zFromBrowser = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join"),
    key: z.string().min(1).max(100),
    name: zPersonName,
    /** The same for as long as the page is open: coming back takes over the place it had */
    self: z.string().min(8).max(60).optional(),
  }),
  /** `n` counts this page's edits, so it can ask after a lost connection which ones arrived */
  z.object({
    type: z.literal("edit"),
    ops: zOps,
    n: z.number().int().min(1).optional(),
  }),
  /** Is anyone there? A dead connection says nothing by itself. */
  z.object({ type: z.literal("ping") }),
  z.object({ type: z.literal("trail"), trail: zTrail }),
  z.object({ type: z.literal("spot"), change: zSpot.partial() }),
  /** Only sent while someone follows */
  z.object({ type: z.literal("camera"), camera: zCamera }),
  z.object({ type: z.literal("follow"), id: z.string().max(20).nullable() }),
  z.object({ type: z.literal("name"), name: zPersonName }),
]);
export type FromBrowser = z.infer<typeof zFromBrowser>;

/** `color` counts from 0; the page picks the actual colour */
export type Person = { id: string; name: string; color: number };
export type FromServer<D = Drawing> =
  | {
      type: "welcome";
      doc: D;
      you: Person;
      people: (Person & { at: At | null; spot: Spot | null })[];
      /** The last of your edits that is in `doc`; 0 when none is known */
      done: number;
    }
  | { type: "edit"; ops: Op[] }
  /** Your last edit is in, with what the server had to correct in it */
  | { type: "accepted"; fix: Op[] }
  /** `tooBig`: the drawing has no room for it; otherwise it clashed with someone else's */
  | { type: "refused"; tooBig?: true }
  /** `here`: they just came in, or came back; otherwise only their name changed */
  | { type: "person"; person: Person; here?: true }
  | { type: "left"; id: string }
  /** Everyone whose pointer moved since the last one, in a single message */
  | { type: "trails"; trails: [id: string, trail: Sample[]][] }
  | { type: "pong" }
  | { type: "spot"; id: string; change: Partial<Spot> }
  | { type: "camera"; id: string; camera: Camera }
  /** How many people follow you */
  | { type: "followers"; count: number };

/**
 * Why the server closed the room. After `tooFast` or any code that isn't here the browser waits and
 * comes back with what it still has to send; the others are final.
 */
export const CLOSED = {
  badMessage: 4400,
  noDrawing: 4404,
  full: 4429,
  /** This visitor has too many rooms open */
  tooMany: 4430,
  tooFast: 4431,
} as const;
