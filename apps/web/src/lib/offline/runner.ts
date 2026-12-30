import type { Outcome } from "./deliver";
import { isPending, type Job, type JobStore } from "./job";

const MAX_TRIES = 8;

type Tools = {
  store: JobStore;
  deliver: (job: Job) => Promise<Outcome>;
  onFinish: (job: Job) => unknown;
  now?: () => number;
};
/** What is left: nothing, a connection to wait for, or a time to try again. */
export type Left = { offline: boolean; next: number | null };

function changeFor(job: Job, outcome: Outcome, now: number): Partial<Job> {
  const over = { finished: now, request: {} };
  switch (outcome.kind) {
    case "done":
      return { ...over, state: "done", result: outcome.file };
    case "failed":
      return { ...over, state: "failed", error: outcome.message };
    case "offline":
      return { state: "waiting" };
    case "later":
      return job.tries + 1 >= MAX_TRIES
        ? {
            ...over,
            state: "failed",
            error: "The server was too busy. Try it again from the tool.",
          }
        : {
            state: "waiting",
            tries: job.tries + 1,
            after: now + outcome.ms,
          };
  }
}

/**
 * Sends what is waiting, oldest first. The caller holds the lock, so a job that still says
 * "working" belongs to a page or worker that was closed halfway, and is sent again.
 */
export async function runJobs({
  store,
  deliver,
  onFinish,
  now = Date.now,
}: Tools): Promise<Left> {
  for (;;) {
    const pending = (await store.list())
      .filter(isPending)
      .toSorted((a, b) => a.created - b.created);
    const job = pending.find(({ after }) => after <= now());
    if (!job) {
      const next = Math.min(...pending.map(({ after }) => after));
      return { offline: false, next: pending.length ? next : null };
    }
    if (!(await store.update(job.id, { state: "working" }))) continue;
    const outcome = await deliver(job);
    const saved = await store
      .update(job.id, changeFor(job, outcome, now()))
      .catch(() =>
        store.update(job.id, {
          state: "failed",
          finished: now(),
          request: {},
          error: "This device has no room left for the result.",
        }),
      );
    if (saved?.finished) await onFinish(saved);
    if (outcome.kind === "offline") return { offline: true, next: null };
  }
}
