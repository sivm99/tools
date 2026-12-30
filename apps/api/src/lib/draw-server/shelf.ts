import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { type Drawing, zDrawing } from "$/lib/draw";
import { AppError } from "$/lib/errors";

const DAY = 24 * 60 * 60_000;
/** A drawing nobody opened or changed for this long is removed */
export const KEPT_FOR = 365 * DAY;
/** The disk is shared with other sites, so new drawings stop here */
const FULL_AT = 5 * 1024 ** 3;

const token = (bytes: number) =>
  Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString(
    "base64url",
  );
const hash = (key: string) =>
  new Bun.CryptoHasher("sha256").update(key).digest("hex");

function openDatabase(dir: string) {
  if (dir === ":memory:") return new Database(dir, { strict: true });
  mkdirSync(dir, { recursive: true });
  const db = new Database(join(dir, "drawings.sqlite"), {
    create: true,
    strict: true,
  });
  db.run("PRAGMA journal_mode = WAL");
  return db;
}

/** Drawings in one SQLite file. Anyone with the id can read; changing one takes its edit key. */
export class Shelf {
  #db: Database;

  constructor(dir: string) {
    this.#db = openDatabase(dir);
    this.#db.run(`CREATE TABLE IF NOT EXISTS drawings (
      id TEXT PRIMARY KEY,
      key_hash TEXT NOT NULL,
      doc TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      opened_at INTEGER NOT NULL
    )`);
  }

  create(doc: Drawing) {
    if (this.#size() > FULL_AT)
      throw new AppError(
        503,
        "Drawings can't be shared right now. Try again later.",
        "busy",
      );
    const id = token(9);
    const editKey = token(24);
    const now = Date.now();
    this.#db
      .query("INSERT INTO drawings VALUES (?, ?, ?, ?, ?, ?)")
      .run(id, hash(editKey), JSON.stringify(doc), now, now, now);
    return { id, editKey };
  }

  get(id: string) {
    const row = this.#db
      .query<{ doc: string; updated_at: number }, [string]>(
        "SELECT doc, updated_at FROM drawings WHERE id = ?",
      )
      .get(id);
    if (!row) return null;
    const now = Date.now();
    this.#db
      .query("UPDATE drawings SET opened_at = ? WHERE id = ? AND opened_at < ?")
      .run(now, id, now - DAY);
    return {
      id,
      doc: zDrawing.parse(JSON.parse(row.doc)),
      updatedAt: row.updated_at,
    };
  }

  /** False when it doesn't exist or the key is wrong */
  mayEdit(id: string, editKey: string) {
    return (
      this.#db
        .query("SELECT 1 FROM drawings WHERE id = ? AND key_hash = ?")
        .get(id, hash(editKey)) !== null
    );
  }

  /** Check `mayEdit` first */
  write(id: string, doc: Drawing) {
    this.#db
      .query("UPDATE drawings SET doc = ?, updated_at = ? WHERE id = ?")
      .run(JSON.stringify(doc), Date.now(), id);
  }

  sweep(now = Date.now()) {
    return this.#db
      .query("DELETE FROM drawings WHERE max(opened_at, updated_at) < ?")
      .run(now - KEPT_FOR).changes;
  }

  close() {
    this.#db.close();
  }

  #size() {
    const { bytes } = this.#db
      .query<{ bytes: number }, []>(
        `SELECT (page_count - freelist_count) * page_size AS bytes
         FROM pragma_page_count, pragma_freelist_count, pragma_page_size`,
      )
      .get()!;
    return bytes;
  }
}
