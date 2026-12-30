import {
  apply,
  diff,
  type Drawing,
  merge,
  type Op,
  repairDrawing,
} from "$/lib/draw";

import { link } from "./link";
import { isOpen, post } from "./people";
import { sendSpot } from "./presence";

const SEND_EVERY = 50;
let edits = 0;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
let flushedAt = 0;

function sendEdits() {
  const { host, agreed, sent, room, compared } = link;
  if (!isOpen() || agreed === null || sent || host!.room()?.id !== room) return;
  const doc = host!.doc();
  // most of what happens on the canvas leaves the drawing alone
  if (doc === compared.doc && agreed === compared.agreed) return;
  link.compared = { doc, agreed };
  const ops = diff(agreed, doc);
  if (ops.length === 0) return;
  link.sent = { n: ++edits, ops };
  post({ type: "edit", ...link.sent });
}

/** The first change goes out at once; more in quick succession share a message. */
export function sendSoon() {
  if (!link.room) return;
  const wait = Math.max(0, flushedAt + SEND_EVERY - performance.now());
  flushTimer ??= setTimeout(() => {
    flushTimer = undefined;
    flushedAt = performance.now();
    sendEdits();
    sendSpot();
  }, wait);
}

/** Edits made here that the server hasn't been sent yet. */
export const unsent = () =>
  link.agreed === null
    ? []
    : diff(apply(link.agreed, link.sent?.ops ?? []), link.host!.doc());

/** Puts as many of these edits on top as fit: one that clashes doesn't take the others with it. */
export function keepMine(doc: Drawing, ops: Op[]): Drawing {
  const all = merge(doc, ops, repairDrawing);
  if (all !== null) return all;
  return ops.reduce((d, op) => merge(d, [op], repairDrawing) ?? d, doc);
}

/** The server's copy moved to `next`: put our own edits back on top of it. */
export function rebase(next: Drawing, ops: Op[]) {
  const mine = unsent();
  link.agreed = next;
  link.host!.adopt(keepMine(keepMine(next, link.sent?.ops ?? []), mine), ops);
}
