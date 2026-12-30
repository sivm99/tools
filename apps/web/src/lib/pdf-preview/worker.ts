import { Engine, OpenError } from "./engine";
import type { Request, Response } from "./protocol";

const MAX_OPEN = 4;

/** Oldest use first. */
const open = new Map<number, number>();
const queue: Request[] = [];
let engine: Promise<Engine> | undefined;
let busy = false;

const reply = (response: Response, transfer: Transferable[] = []) =>
  self.postMessage(response, { transfer });

const loadEngine = () => {
  engine ??= Engine.load("/wasm/preview.wasm").catch((error: unknown) => {
    engine = undefined;
    throw error;
  });
  return engine;
};

async function handleOf(pdf: Engine, { doc, file, password }: Request) {
  let handle = open.get(doc);
  if (handle === undefined) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const [oldest] = open;
    if (oldest && open.size >= MAX_OPEN) {
      open.delete(oldest[0]);
      pdf.close(oldest[1]);
    }
    handle = pdf.open(bytes, password);
  }
  open.delete(doc);
  open.set(doc, handle);
  return handle;
}

async function run(request: Request) {
  const { id } = request;
  const pdf = await loadEngine();
  reply({ kind: "start", id });
  const handle = await handleOf(pdf, request);
  if (request.kind === "info")
    return reply({ kind: "done", id, result: { pages: pdf.pages(handle) } });
  const image = pdf.render(handle, request.page, request.width);
  const result = await createImageBitmap(image);
  return reply({ kind: "done", id, result }, [result]);
}

function fail(id: number, error: unknown) {
  if (error instanceof OpenError)
    return reply({ kind: "failed", id, code: error.code });
  if (error instanceof WebAssembly.RuntimeError)
    return reply({ kind: "crash", id });
  return reply({ kind: "failed", id, code: "unavailable" });
}

/** Page sizes first, then the page asked for last: that is the one on screen. */
const next = () => {
  const info = queue.findIndex((request) => request.kind === "info");
  return info < 0 ? queue.pop() : queue.splice(info, 1)[0];
};

async function drain() {
  if (busy) return;
  busy = true;
  for (let request = next(); request; request = next()) {
    const { id } = request;
    await run(request).catch((error: unknown) => fail(id, error));
    // Lets newer requests in before the next one is picked.
    await new Promise((resolve) => setTimeout(resolve));
  }
  busy = false;
}

self.onmessage = ({ data }: MessageEvent<Request>) => {
  queue.push(data);
  void drain();
};
