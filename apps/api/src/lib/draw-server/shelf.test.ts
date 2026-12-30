import { Database } from "bun:sqlite";
import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { diff, emptyDrawing } from "$/lib/draw";

import { Rooms } from "./rooms";
import { KEPT_FOR, Shelf } from "./shelf";

const DAY = 24 * 60 * 60_000;
const dir = mkdtempSync(join(tmpdir(), "drawings-"));
afterAll(() => rmSync(dir, { recursive: true }));

test("drawings nobody opened for a year go, and opening one keeps it", () => {
  const home = join(dir, "sweep");
  const shelf = new Shelf(home);
  const { id: old } = shelf.create(emptyDrawing("Old"));
  const { id: opened } = shelf.create(emptyDrawing("Opened"));
  const db = new Database(join(home, "drawings.sqlite"));
  db.run("UPDATE drawings SET opened_at = ?1, updated_at = ?1", [
    Date.now() - KEPT_FOR - DAY,
  ]);
  shelf.get(opened);
  expect(shelf.sweep()).toBe(1);
  expect(shelf.get(old)).toBeNull();
  expect(shelf.get(opened)!.doc.title).toBe("Opened");

  // being opened is written down once a day, not every time
  const openedAt = () =>
    db.query<{ opened_at: number }, []>("SELECT opened_at FROM drawings").get()!
      .opened_at;
  const hourAgo = Date.now() - DAY / 24;
  db.run("UPDATE drawings SET opened_at = ?", [hourAgo]);
  shelf.get(opened);
  expect(openedAt()).toBe(hourAgo);
  db.close();
  shelf.close();
});

test("stopping the server saves what people just drew", () => {
  const home = join(dir, "stop");
  const shelf = new Shelf(home);
  const { id, editKey } = shelf.create(emptyDrawing());
  const rooms = new Rooms(shelf);
  const socket = { send: () => 0, close: () => {}, terminate: () => {} };
  rooms.open("c", id, "visitor", socket);
  const say = (message: object) => rooms.message("c", JSON.stringify(message));
  say({ type: "join", key: editKey, name: "Ann" });
  say({ type: "edit", ops: diff(emptyDrawing(), emptyDrawing("Just now")) });
  expect(shelf.get(id)!.doc.title).toBe("");
  rooms.saveAll();
  shelf.close();

  const again = new Shelf(home);
  expect(again.get(id)!.doc.title).toBe("Just now");
  expect(again.mayEdit(id, editKey)).toBe(true);
  expect(again.mayEdit(id, "wrong")).toBe(false);
  again.close();
});
