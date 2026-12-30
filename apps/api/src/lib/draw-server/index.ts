import { DATA_DIR } from "$/env";

import { Rooms } from "./rooms";
import { Shelf } from "./shelf";

export const shelf = new Shelf(DATA_DIR);
export const rooms = new Rooms(shelf);

shelf.sweep();
setInterval(() => shelf.sweep(), 24 * 60 * 60_000).unref();

/** The last thing the process does */
export function closeDrawings() {
  rooms.saveAll();
  shelf.close();
}
