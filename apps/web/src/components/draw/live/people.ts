import type { At, Camera, FromBrowser, Person, Spot } from "$/lib/draw";
import { NAME_LENGTH } from "$/lib/draw";
import { create } from "zustand";

import { link } from "./link";
import { Trail } from "./trail";

const NAME_KEY = "tools-draw-name";

type Live = {
  status: "off" | "connecting" | "on";
  me: Person | null;
  /** Everyone else in the room. */
  people: Person[];
  name: string;
  /** Whose screen this one follows. */
  following: string | null;
};

const FIRST = "Bright Calm Clever Happy Kind Lucky Quick Sunny Swift Witty";
const LAST = "Falcon Heron Koala Lynx Mynah Otter Panda Peacock Tiger Yak";
const any = (words: string) => {
  const all = words.split(" ");
  return all[Math.floor(Math.random() * all.length)]!;
};

export function keepName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    // storage full or blocked: the name lasts until the page closes
  }
}
/** The name given before, or a made-up one. */
function restoreName() {
  try {
    const kept = localStorage.getItem(NAME_KEY);
    if (kept) return kept.slice(0, NAME_LENGTH);
  } catch {
    // unreadable storage: use a new name
  }
  const name = `${any(FIRST)} ${any(LAST)}`;
  keepName(name);
  return name;
}

export const useLive = create<Live>()(() => ({
  status: "off",
  me: null,
  people: [],
  name: restoreName(),
  following: null,
}));

/** Where the others are. Kept out of the store: it changes too often to render from. */
export type Place = Spot & {
  at: At | null;
  camera: Camera | null;
  trail: Trail;
};
export const spots = new Map<string, Place>();
export const placeOf = (id: string): Place =>
  spots.get(id) ?? {
    selected: "",
    carry: null,
    at: null,
    camera: null,
    trail: new Trail(),
  };
export const spotWatchers = new Set<() => void>();
export function spotsMoved() {
  for (const watch of spotWatchers) watch();
}

export const isOpen = () =>
  useLive.getState().status === "on" &&
  link.socket?.readyState === WebSocket.OPEN;
export const post = (message: FromBrowser) =>
  link.socket?.send(JSON.stringify(message));
export function send(message: FromBrowser) {
  if (isOpen()) post(message);
}
