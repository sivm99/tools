import { create } from "zustand";

import { JOBS_CHANNEL, savedJobs } from "./db";
import {
  hasSecrets,
  isExpired,
  isPending,
  type Job,
  type JobStore,
  newJob,
} from "./job";
import type { Unsent } from "./request";

/**
 * `saved` mirrors what is on disk. `kept` holds jobs with passwords: they stay in this page's
 * memory, are never written anywhere, and are gone when it closes.
 */
export const useJobs = create<{ saved: Job[]; kept: Job[] }>()(() => ({
  saved: [],
  kept: [],
}));

export const keptJobs: JobStore = {
  list: () => Promise.resolve(useJobs.getState().kept),
  update(id, change) {
    let updated: Job | null = null;
    useJobs.setState(({ kept }) => ({
      kept: kept.map((job) => {
        if (job.id !== id) return job;
        updated = { ...job, ...change };
        return updated;
      }),
    }));
    return Promise.resolve(updated);
  },
};

const isKept = (id: string) =>
  useJobs.getState().kept.some((job) => job.id === id);

const refresh = async () => {
  const now = Date.now();
  const jobs = await savedJobs.list();
  useJobs.setState({ saved: jobs.filter((job) => !isExpired(job, now)) });
};

export async function followJobs() {
  new BroadcastChannel(JOBS_CHANNEL).onmessage = () => void refresh();
  await refresh();
}

export async function addJob({ id, path, request }: Unsent) {
  const { pathname, search } = window.location;
  const job = newJob(id, path, pathname + search, request, Date.now());
  if (hasSecrets(request.secrets))
    useJobs.setState(({ kept }) => ({ kept: [...kept, job] }));
  else {
    await savedJobs.add(job);
    await refresh();
  }
}

export async function removeJob(id: string) {
  if (isKept(id))
    useJobs.setState(({ kept }) => ({
      kept: kept.filter((job) => job.id !== id),
    }));
  else await savedJobs.remove(id);
}

export const useJob = (id: string | undefined) =>
  useJobs(({ saved, kept }) =>
    [...saved, ...kept].find((job) => job.id === id),
  );

export const anyPending = () => {
  const { saved, kept } = useJobs.getState();
  return [...saved, ...kept].some(isPending);
};
