import { isExpired, type Job, type JobStore, ROOM, sizeOfJob } from "./job";

/** Tells every tab, this one included, that the saved jobs changed. */
export const JOBS_CHANNEL = "tools-jobs";

let database: Promise<IDBDatabase> | null = null;
let channel: BroadcastChannel | null = null;

const settled = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open() {
  if (database) return database;
  const request = indexedDB.open("tools-offline", 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore("jobs", { keyPath: "id" });
    request.result.createObjectStore("inbox", { autoIncrement: true });
  };
  database = settled(request).then((db) => {
    const forget = () => {
      db.close();
      database = null;
    };
    db.onversionchange = forget;
    db.onclose = forget;
    return db;
  });
  database.catch(() => {
    database = null;
  });
  return database;
}

/** Resolves once everything `work` asked for is really on disk. */
async function transact<T>(
  name: "jobs" | "inbox",
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const tx = (await open()).transaction(name, mode);
  const written = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
  const [result] = await Promise.all([work(tx.objectStore(name)), written]);
  return result;
}

function changed() {
  channel ??= new BroadcastChannel(JOBS_CHANNEL);
  channel.postMessage("changed");
}

export const savedJobs: JobStore & {
  add(job: Job): Promise<void>;
  remove(id: string): Promise<void>;
  purge(now: number): Promise<void>;
} = {
  list: () =>
    transact("jobs", "readonly", (store) =>
      settled(store.getAll() as IDBRequest<Job[]>),
    ),

  async update(id, change) {
    const next = await transact("jobs", "readwrite", async (store) => {
      const job = await settled(store.get(id) as IDBRequest<Job | undefined>);
      if (!job) return null;
      const updated = { ...job, ...change };
      await settled(store.put(updated));
      return updated;
    });
    changed();
    return next;
  },

  async add(job) {
    await transact("jobs", "readwrite", async (store) => {
      const jobs = await settled(store.getAll() as IDBRequest<Job[]>);
      const used = jobs.reduce((sum, item) => sum + sizeOfJob(item), 0);
      if (used + sizeOfJob(job) > ROOM)
        throw new Error(
          "The waiting list is full. Download or remove something from it first.",
        );
      await settled(store.put(job));
    });
    changed();
  },

  async remove(id) {
    await transact("jobs", "readwrite", (store) => settled(store.delete(id)));
    changed();
  },

  async purge(now) {
    const old = (await this.list()).filter((job) => isExpired(job, now));
    for (const { id } of old) await this.remove(id);
  },
};

/** Files shared from another app, until a page picks them up. */
export const inbox = {
  put: (files: File[]) =>
    transact("inbox", "readwrite", (store) => settled(store.add(files))),
  take: () =>
    transact("inbox", "readwrite", async (store) => {
      const all = await settled(store.getAll() as IDBRequest<File[][]>);
      await settled(store.clear());
      return all.flat();
    }),
};
