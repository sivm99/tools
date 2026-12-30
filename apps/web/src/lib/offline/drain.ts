import { savedJobs } from "./db";
import { deliver } from "./deliver";
import type { Job } from "./job";
import { type Left, runJobs } from "./runner";

/** Also the name of the background sync. */
export const JOBS_TAG = "tools-jobs";

/** Runs the saved jobs. The lock is shared by all tabs and the worker, so each runs once. */
export const drainSaved = (onFinish: (job: Job) => unknown): Promise<Left> =>
  navigator.locks.request(JOBS_TAG, async () => {
    await savedJobs.purge(Date.now());
    return runJobs({ store: savedJobs, deliver, onFinish });
  });

export async function notify(
  registration: ServiceWorkerRegistration | undefined,
  { id, state, title, error, page }: Job,
) {
  if (!("Notification" in globalThis)) return;
  if (Notification.permission !== "granted") return;
  await registration?.showNotification(
    state === "done" ? "Your file is ready" : "That didn't work",
    {
      tag: id,
      body: error ? `${title}: ${error}` : title,
      icon: "/favicon.svg",
      data: { page },
    },
  );
}
