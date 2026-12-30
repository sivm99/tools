import { afterEach, describe, expect, spyOn, test } from "bun:test";

import { deliver, type Outcome } from "./deliver";
import { hasSecrets, type Job, type JobStore, newJob } from "./job";
import { dropToken, type ToolRequest } from "./request";
import { runJobs } from "./runner";

const FILE = new File(["hello"], "a.png");

function storeOf(...jobs: Job[]) {
  const all = new Map(jobs.map((job) => [job.id, job]));
  const store: JobStore = {
    list: () => Promise.resolve([...all.values()]),
    update(id, change) {
      const job = all.get(id);
      if (!job) return Promise.resolve(null);
      const next = { ...job, ...change };
      all.set(id, next);
      return Promise.resolve(next);
    },
  };
  return { all, store };
}
const job = (id: string, created = 0, request: ToolRequest = { file: FILE }) =>
  newJob(id, "/image/process", "/image/compress?quality=60", request, created);

describe("runJobs", () => {
  const DONE: Outcome = { kind: "done", file: FILE };

  test("runs oldest first, keeps the result and lets go of the input", async () => {
    const { all, store } = storeOf(job("new", 2), job("old", 1));
    const sent: string[] = [];
    const told: string[] = [];
    const left = await runJobs({
      store,
      deliver: ({ id }) => {
        sent.push(id);
        return Promise.resolve(DONE);
      },
      onFinish: ({ id }) => told.push(id),
      now: () => 100,
    });
    expect(sent).toEqual(["old", "new"]);
    expect(told).toEqual(sent);
    expect(left).toEqual({ offline: false, next: null });
    expect(all.get("old")).toMatchObject({
      state: "done",
      result: FILE,
      finished: 100,
      request: {},
    });
  });

  test("two runners behind one lock send each job once", async () => {
    const { store } = storeOf(job("a"), job("b", 1));
    let sent = 0;
    let lock: Promise<unknown> = Promise.resolve();
    const run = () => {
      const turn = lock.then(() =>
        runJobs({
          store,
          deliver: async () => {
            sent++;
            await Bun.sleep(1);
            return DONE;
          },
          onFinish: () => undefined,
        }),
      );
      lock = turn;
      return turn;
    };
    await Promise.all([run(), run()]);
    expect(sent).toBe(2);
  });

  test("stops at a lost connection and leaves everything waiting", async () => {
    const { all, store } = storeOf(job("a"), job("b", 1));
    let sent = 0;
    const left = await runJobs({
      store,
      deliver: () => {
        sent++;
        return Promise.resolve({ kind: "offline" });
      },
      onFinish: () => undefined,
    });
    expect(sent).toBe(1);
    expect(left.offline).toBe(true);
    expect([...all.values()].every(({ state }) => state === "waiting")).toBe(
      true,
    );
  });

  test("picks up a job whose page was closed halfway", async () => {
    const { all, store } = storeOf({ ...job("a"), state: "working" });
    await runJobs({
      store,
      deliver: () => Promise.resolve(DONE),
      onFinish: () => undefined,
    });
    expect(all.get("a")?.state).toBe("done");
  });

  test("waits as long as the server asks, and does the others meanwhile", async () => {
    const { all, store } = storeOf(job("busy"), job("fine", 1));
    const left = await runJobs({
      store,
      deliver: ({ id }) =>
        Promise.resolve(id === "busy" ? { kind: "later", ms: 5000 } : DONE),
      onFinish: () => undefined,
      now: () => 100,
    });
    expect(all.get("fine")?.state).toBe("done");
    expect(all.get("busy")).toMatchObject({ state: "waiting", tries: 1 });
    expect(left).toEqual({ offline: false, next: 5100 });
  });

  test("a job removed while it ran stays removed", async () => {
    const { all, store } = storeOf(job("a"));
    const told: string[] = [];
    await runJobs({
      store,
      deliver: () => {
        all.delete("a");
        return Promise.resolve(DONE);
      },
      onFinish: ({ id }) => told.push(id),
    });
    expect(all.size).toBe(0);
    expect(told).toEqual([]);
  });
});

describe("deliver", () => {
  const session = () => Response.json({ data: { token: "t" } });
  const refuse = (status: number, code: string | null, headers = {}) =>
    Response.json({ message: "No", code }, { status, headers });

  function answer(...posts: (() => Response)[]) {
    dropToken();
    let sessions = 0;
    spyOn(globalThis, "fetch").mockImplementation(((path: string) => {
      if (path === "/api/session") {
        sessions++;
        return Promise.resolve(session());
      }
      return Promise.resolve().then(() => posts.shift()!());
    }) as typeof fetch);
    return () => sessions;
  }
  const lost = () => {
    throw new TypeError("Failed to fetch");
  };
  afterEach(() => {
    spyOn(globalThis, "fetch").mockRestore();
  });

  test("asks for a new token once when the old one is stale", async () => {
    const sessions = answer(
      () => refuse(403, "stale_token"),
      () =>
        new Response("made", {
          headers: {
            "content-disposition": "attachment; filename*=UTF-8''a%20b.webp",
          },
        }),
    );
    const outcome = await deliver(job("a"));
    expect(outcome).toMatchObject({ kind: "done", file: { name: "a b.webp" } });
    expect(sessions()).toBe(2);
  });

  test("honours retry-after", async () => {
    answer(() => refuse(429, "rate_limited", { "retry-after": "42" }));
    expect(await deliver(job("a"))).toEqual({ kind: "later", ms: 42_000 });
  });

  test("gives up on a refusal with the server's words", async () => {
    answer(() => refuse(422, null));
    expect(await deliver(job("a"))).toEqual({ kind: "failed", message: "No" });
  });

  test("a broken upload blocks the others only when the server is gone too", async () => {
    answer(lost);
    expect(await deliver(job("a"))).toEqual({ kind: "later", ms: 15_000 });
    dropToken();
    spyOn(globalThis, "fetch").mockImplementation((() =>
      Promise.reject(new TypeError())) as unknown as typeof fetch);
    expect(await deliver(job("a"))).toEqual({ kind: "offline" });
  });
});

test("empty passwords aren't secrets", () => {
  expect(hasSecrets({ passwords: [null, null] })).toBe(false);
  expect(hasSecrets({ passwords: [null, "x"] })).toBe(true);
  expect(hasSecrets({ newPassword: "x", passwords: [] })).toBe(true);
  const open = job("a", 0, { file: FILE, secrets: { passwords: [null] } });
  expect(open.request).toEqual({ file: FILE });
});
