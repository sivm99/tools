import { toast } from "sonner";

import { deliver } from "./deliver";
import { drainSaved, JOBS_TAG, notify } from "./drain";
import type { Job } from "./job";
import {
  addJob,
  anyPending,
  followJobs,
  keptJobs,
  useJobs,
} from "./jobs-store";
import type { Unsent } from "./request";
import { type Left, runJobs } from "./runner";

type SyncManager = { register(tag: string): Promise<void> };
type WithSync = ServiceWorkerRegistration & { sync?: SyncManager };

const FIRST_RETRY = 15_000;
const LONGEST_RETRY = 5 * 60_000;

const registration = async (): Promise<WithSync | undefined> =>
  navigator.serviceWorker?.getRegistration();

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let misses = 0;

async function finished(job: Job) {
  if (document.visibilityState === "hidden")
    await notify(await registration(), job);
  else if (job.state === "done") toast.success(`${job.title} is ready`);
  else toast.error(`${job.title}: ${job.error}`);
}

function planNext(left: Left[]) {
  clearTimeout(timer);
  const waits = left.flatMap(({ next }) =>
    next === null ? [] : [next - Date.now()],
  );
  if (left.some(({ offline }) => offline))
    waits.push(Math.min(LONGEST_RETRY, FIRST_RETRY * 2 ** misses++));
  else misses = 0;
  if (waits.length)
    timer = setTimeout(runWaiting, Math.max(1000, Math.min(...waits)));
}

async function run() {
  do {
    again = false;
    planNext(
      await Promise.all([
        drainSaved(finished),
        runJobs({ store: keptJobs, deliver, onFinish: finished }),
      ]),
    );
  } while (again);
}

export function runWaiting() {
  if (!navigator.onLine || !anyPending()) return;
  if (running) {
    again = true;
    return;
  }
  running = run()
    .catch((error: unknown) => console.error(error))
    .finally(() => {
      running = null;
    });
}

/** Lets the browser wake the worker when there is a connection, even after the tab is closed. */
async function askForSync() {
  await (await registration())?.sync?.register(JOBS_TAG);
}

export async function doLater(unsent: Unsent) {
  try {
    await addJob(unsent);
  } catch (error) {
    toast.error(
      error instanceof DOMException
        ? "This device has no room to keep it"
        : (error as Error).message,
    );
    return;
  }
  await askForSync().catch(() => undefined);
  runWaiting();
}

/** Only useful where the work goes on in the background. */
export const canOfferNotice = () =>
  "Notification" in window && Notification.permission === "default";

export async function startSync() {
  window.addEventListener("online", () => {
    misses = 0;
    runWaiting();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") runWaiting();
  });
  window.addEventListener("beforeunload", (e) => {
    if (useJobs.getState().kept.length) e.preventDefault();
  });
  await followJobs();
  if (anyPending()) await askForSync().catch(() => undefined);
  runWaiting();
}
