import { describe, expect, test } from "bun:test";

import { SECTIONS } from "@/lib/catalog";

import { createMatcher, PATIENCE, type Press, type Where } from "./match";
import { ariaKeys, capsOf, GROUPS, SHORTCUTS } from "./registry";
import { neighbour } from "./start";

const HERE: Where = {
  typing: false,
  dialog: null,
  draw: false,
  singles: true,
};
const key = (name: string, more: Partial<Press> = {}): Press => ({
  key: name,
  code: "",
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  at: 0,
  ...more,
});
const press = (one: Press, where: Partial<Where> = {}, mac = false) =>
  createMatcher(mac)(one, { ...HERE, ...where })?.id;

describe("registry", () => {
  test("no key means two things, and none is a prefix of a sequence", () => {
    const keys = SHORTCUTS.flatMap((s) => s.keys);
    expect(new Set(keys).size).toBe(keys.length);
    const ids = SHORTCUTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const start of keys.filter((k) => k.includes(" ")))
      expect(keys).not.toContain(start.split(" ")[0]!);
  });

  test("every shortcut is in a group that is shown, every section has one", () => {
    for (const { group } of SHORTCUTS) expect(GROUPS).toContain(group);
    for (const { id } of SECTIONS)
      expect(SHORTCUTS.some((s) => s.id === `go-${id}`)).toBe(true);
  });

  test("names the keys of this kind of computer", () => {
    expect(capsOf("mod+k", true)).toEqual(["⌘", "K"]);
    expect(capsOf("mod+enter", false)).toEqual(["Ctrl", "Enter"]);
    expect(capsOf("g p")).toEqual(["G", "P"]);
    expect(ariaKeys("search", false)).toBe("Control+K /");
  });
});

describe("matching", () => {
  test("⌘K on a Mac, Ctrl+K elsewhere, never the other", () => {
    expect(press(key("k", { metaKey: true }), {}, true)).toBe("search");
    expect(press(key("k", { ctrlKey: true }), {}, true)).toBeUndefined();
    expect(press(key("k", { ctrlKey: true }))).toBe("search");
    expect(press(key("k", { metaKey: true }))).toBeUndefined();
  });

  test("other modifiers and held keys are left alone", () => {
    const ctrl = { ctrlKey: true };
    expect(press(key("k", { ...ctrl, shiftKey: true }))).toBeUndefined();
    expect(press(key("k", { ...ctrl, altKey: true }))).toBeUndefined();
    expect(press(key("m", { altKey: true }))).toBeUndefined();
    expect(press(key("M", { shiftKey: true }))).toBeUndefined();
    expect(press(key("t", { repeat: true }))).toBeUndefined();
    expect(press(key("t", ctrl))).toBeUndefined();
  });

  test("caps lock, shifted signs, AltGr and other alphabets work", () => {
    expect(press(key("M"))).toBe("map");
    expect(press(key("?", { shiftKey: true }))).toBe("shortcuts");
    const altGr = { ctrlKey: true, altKey: true, altGraph: true };
    expect(press(key("[", altGr))).toBe("previous");
    expect(press(key("ь", { code: "KeyM" }))).toBe("map");
  });

  test("while typing only ⌘ and Ctrl shortcuts count", () => {
    for (const { keys } of SHORTCUTS)
      for (const k of keys.filter((one) => one.length === 1))
        expect(press(key(k), { typing: true })).toBeUndefined();
    const enter = key("Enter", { ctrlKey: true });
    expect(press(enter, { typing: true })).toBe("run");
  });

  test("an open dialog keeps the keyboard, except from its own keys", () => {
    const search = key("k", { ctrlKey: true });
    expect(press(key("m"), { dialog: "guide" })).toBeUndefined();
    expect(press(search, { dialog: "" })).toBeUndefined();
    expect(press(search, { dialog: "tool-map" })).toBe("search");
    expect(press(key("?"), { dialog: "shortcuts" })).toBe("shortcuts");
    expect(press(key("?"), { dialog: "command-menu" })).toBeUndefined();
  });

  test("on the Draw page only search is left", () => {
    const draw = { draw: true };
    for (const { id, keys } of SHORTCUTS)
      for (const k of keys.filter((one) => !one.includes(" "))) {
        const isMod = k.startsWith("mod+");
        const one = key(k.replace("mod+", ""), { ctrlKey: isMod });
        expect(press(one, draw)).toBe(
          isMod && id === "search" ? "search" : undefined,
        );
      }
  });

  test("single keys can be turned off", () => {
    expect(press(key("m"), { singles: false })).toBeUndefined();
    const search = key("k", { ctrlKey: true });
    expect(press(search, { singles: false })).toBe("search");
  });
});

describe("G, then a letter", () => {
  const go = (...presses: Press[]) => {
    const match = createMatcher(false);
    return presses.map((one) => match(one, HERE)?.id);
  };

  test("goes to a section or home", () => {
    expect(go(key("g"), key("p", { at: 300 }))).toEqual([undefined, "go-pdf"]);
    expect(go(key("g"), key("h", { at: 300 }))[1]).toBe("home");
    expect(go(key("g"), key("d", { at: PATIENCE }))[1]).toBe("go-draw");
  });

  test("is forgotten after a while, or after another key", () => {
    expect(go(key("g"), key("p", { at: PATIENCE + 1 }))[1]).toBeUndefined();
    expect(go(key("g"), key("x", { at: 100 }), key("p", { at: 200 }))).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });

  test("swallows a wrong second key instead of doing something else", () => {
    expect(go(key("g"), key("t", { at: 100 }), key("t", { at: 200 }))).toEqual([
      undefined,
      undefined,
      "theme",
    ]);
  });

  test("does not start in a field", () => {
    const match = createMatcher(false);
    match(key("g"), { ...HERE, typing: true });
    expect(match(key("p", { at: 100 }), HERE)).toBeNull();
  });
});

test("[ and ] go round the section", () => {
  expect(neighbour("/pdf/merge", 1)).toBe("/pdf/split");
  expect(neighbour("/pdf/merge", -1)).toBe("/pdf/repair");
  expect(neighbour("/pdf", 1)).toBe("/pdf/merge");
  expect(neighbour("/draw", 1)).toBeUndefined();
  expect(neighbour("/", 1)).toBeUndefined();
});
