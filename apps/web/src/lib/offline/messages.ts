/** What a page may ask the service worker. */
export type ToWorker =
  | { type: "save"; used: string[]; all: boolean }
  | { type: "compare"; entry: string }
  | { type: "activate" };
