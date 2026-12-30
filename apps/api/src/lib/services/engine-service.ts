import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

import { ENGINE_PATH, ENGINE_SLOTS, WORK_DIR } from "$/env";
import { AppError } from "$/lib/errors";
import type { Secrets } from "$/lib/tools/common";
import { Slots } from "$/lib/utils/slots";

export type EngineJob = {
  op: string;
  files: File[];
  options?: unknown;
  secrets?: Secrets;
};
export type EngineFile = { name: string; bytes: Uint8Array<ArrayBuffer> };
export type EngineResult = {
  files: EngineFile[];
  meta: Record<string, unknown>;
};
type Reply =
  | {
      ok: true;
      files: { path: string; name: string }[];
      meta: EngineResult["meta"];
    }
  | { ok: false; code: string; message: string };

const TIMEOUT_MS = 90_000;
const slots = new Slots(ENGINE_SLOTS, 24);

/** Runs the Rust engine: one process and one private folder per job, both gone when it ends. */
class EngineService {
  async start() {
    await rm(WORK_DIR, { recursive: true, force: true });
    await mkdir(WORK_DIR, { recursive: true, mode: 0o700 });
    if (!(await Bun.file(ENGINE_PATH).exists()))
      console.error(
        `Engine not found at ${ENGINE_PATH}. Run: bun run build:engine`,
      );
  }

  run(job: EngineJob): Promise<EngineResult> {
    return slots.use(() => this.#run(job));
  }

  async #run({ op, files, options = {}, secrets }: EngineJob) {
    const dir = join(WORK_DIR, Bun.randomUUIDv7());
    await mkdir(dir, { mode: 0o700 });
    try {
      const inputs = await Promise.all(
        files.map(async (file, i) => {
          const path = join(dir, `in-${i}`);
          await Bun.write(path, file);
          return { path, name: file.name, password: secrets?.passwords[i] };
        }),
      );
      const reply = await this.#spawn({
        op,
        inputs,
        outDir: dir,
        options,
        secrets,
      });
      const outputs = await Promise.all(
        reply.files.map(async ({ path, name }) => ({
          name,
          bytes: await Bun.file(path).bytes(),
        })),
      );
      return { files: outputs, meta: reply.meta };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  async #spawn(job: unknown) {
    const child = Bun.spawn([ENGINE_PATH], {
      stdin: new Blob([JSON.stringify(job)]),
      stdout: "pipe",
      stderr: "ignore",
      env: {},
      timeout: TIMEOUT_MS,
      killSignal: "SIGKILL",
    });
    const text = await Bun.readableStreamToText(child.stdout);
    await child.exited;
    let reply: Reply;
    try {
      reply = JSON.parse(text) as Reply;
    } catch {
      console.error("Engine died:", child.signalCode ?? child.exitCode);
      throw new AppError(
        422,
        child.signalCode === "SIGKILL"
          ? "That file took too long. Try a smaller one."
          : "That file is too complex to process",
        "too_heavy",
      );
    }
    if (reply.ok) return reply;
    if (reply.code === "internal") {
      console.error("Engine error:", reply.message);
      throw new AppError(422, "Couldn't process that file", "internal");
    }
    throw new AppError(422, reply.message, reply.code);
  }
}

export const engineService = new EngineService();
