import { zDrawing } from "$/lib/draw";

import type { DrawFile } from "./state";

const FILES = "files";
let db: Promise<IDBDatabase> | null = null;

const done = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open() {
  db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("tools-draw", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(FILES, { keyPath: "key" });
    request.onsuccess = () => {
      // Safari drops the connection of a page that slept
      request.result.onclose = () => {
        db = null;
      };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    db = null;
    throw error;
  });
  return db;
}
const files = async (mode: IDBTransactionMode) =>
  (await open()).transaction(FILES, mode).objectStore(FILES);

/** Every drawing made in this browser, the last one worked on first. */
export async function storedFiles(): Promise<DrawFile[]> {
  try {
    const all = (await done((await files("readonly")).getAll())) as DrawFile[];
    return all
      .flatMap((file) => {
        const drawing = zDrawing.safeParse(file.drawing);
        return drawing.success ? [{ ...file, drawing: drawing.data }] : [];
      })
      .sort((a, b) => b.at - a.at);
  } catch {
    // no storage here, as in some private windows: nothing is remembered
    return [];
  }
}

/** False when this browser keeps nothing: the drawing can still be shared or saved as a file. */
export async function storeFile(file: DrawFile) {
  try {
    await done((await files("readwrite")).put(file));
    return true;
  } catch {
    return false;
  }
}

export async function forgetFile(key: string) {
  await done((await files("readwrite")).delete(key));
}
