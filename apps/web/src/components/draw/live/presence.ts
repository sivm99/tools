import type { At, Sample, Spot } from "$/lib/draw";
import { NAME_LENGTH } from "$/lib/draw";

import { unsent } from "./edits";
import { link } from "./link";
import {
  isOpen,
  keepName,
  placeOf,
  send,
  spots,
  spotsMoved,
  useLive,
} from "./people";

const MOVE_EVERY = 33;
/** Pointer samples closer together than this add nothing. */
const SAMPLE_EVERY = 8;
/** This much still waiting to go out: pointers would only come later and later. */
const CROWDED = 64 * 1024;

let moveTimer: ReturnType<typeof setTimeout> | undefined;
let movedAt = 0;

/** Only what is new since the last time. */
export function sendSpot() {
  if (!isOpen()) return;
  const { selected, carry } = link.host!.spot();
  const was = link.spotSent;
  // let go while edits are waiting: the drop goes first, or it would jump back on other screens
  if (!carry && was.carry && link.sent && unsent().length > 0) return;
  const change: Partial<Spot> = {
    ...(selected !== was.selected && { selected }),
    ...(JSON.stringify(carry) !== JSON.stringify(was.carry) && { carry }),
  };
  if (Object.keys(change).length === 0) return;
  link.spotSent = { selected, carry };
  send({ type: "spot", change });
}

export function hearTrail(id: string, trail: Sample[]) {
  if (!useLive.getState().people.some((p) => p.id === id)) return;
  const place = placeOf(id);
  place.trail.add(trail, performance.now());
  spots.set(id, { ...place, at: place.trail.last });
}

function sendHand() {
  const last = link.hand.at(-1);
  if (!last || link.told >= last[0] || !useLive.getState().people.length)
    return;
  if (link.socket!.bufferedAmount > CROWDED) return sendMoveSoon();
  const trail = link.hand.filter(([t]) => t > link.told).slice(-60);
  link.told = last[0];
  send({ type: "trail", trail });
}

function sendMove() {
  if (!isOpen()) return;
  sendHand();
  if (link.followers === 0) return;
  const { following } = useLive.getState();
  const camera = following ? placeOf(following).camera : link.host!.camera();
  if (!camera || camera.join() === link.cameraSent) return;
  link.cameraSent = camera.join();
  send({ type: "camera", camera });
}
export function sendMoveSoon() {
  const wait = Math.max(0, movedAt + MOVE_EVERY - performance.now());
  moveTimer ??= setTimeout(() => {
    moveTimer = undefined;
    movedAt = performance.now();
    sendMove();
  }, wait);
}

/** The pointer moved over the canvas, or left it. `when`: on the page's clock, for moves told together. */
export function pointAt(next: At | null, when = performance.now()) {
  const { hand, told } = link;
  const last = hand.at(-1);
  if (next === null && !last) return;
  if (last && next?.join() === last[1]?.join()) return;
  const t = Math.max(Math.round(when), (last?.[0] ?? -1) + 1);
  // the newest place takes over from one a blink ago, unless that was sent or the pointer came or went
  const sentAlready = last !== undefined && last[0] <= told;
  const before = hand.at(-2);
  if (
    last?.[1] &&
    next &&
    before &&
    !sentAlready &&
    t - before[0] < SAMPLE_EVERY
  )
    hand.pop();
  hand.push([t, next]);
  if (hand.length > 200) hand.splice(0, 80);
  sendMoveSoon();
}
export const cameraMoved = () => {
  if (link.followers > 0) sendMoveSoon();
};

/** Keeps someone's part of the page on this screen, until the camera is moved here. */
export function followPerson(id: string | null) {
  if (useLive.getState().following === id) return;
  useLive.setState({ following: id });
  if (id) spots.set(id, { ...placeOf(id), camera: null });
  send({ type: "follow", id });
  spotsMoved();
}

export function rename(typed: string) {
  const name = typed.slice(0, NAME_LENGTH);
  useLive.setState((s) => ({ name, me: s.me && { ...s.me, name } }));
  const clean = name.trim();
  if (!clean) return;
  keepName(clean);
  send({ type: "name", name: clean });
}
