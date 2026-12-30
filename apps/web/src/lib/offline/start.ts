import { takeHandedFiles } from "./handed";
import { startSync } from "./sync";
import { startWorker } from "./worker-link";

/** Everything that makes the site work without a connection. Loaded once the page is up. */
export function startOffline() {
  for (const start of [startSync, startWorker, takeHandedFiles])
    start().catch((error: unknown) => console.error(error));
}
