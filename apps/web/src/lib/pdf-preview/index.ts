import type {
  InfoRequest,
  PdfErrorCode,
  PdfInfo,
  RenderRequest,
  Request,
  Response,
} from "./protocol";

export type { PdfInfo, PdfPage } from "./protocol";

/** A page that takes longer than this is a trap. */
const HANG_MS = 20_000;

const MESSAGES: Record<PdfErrorCode, string> = {
  password_needed: "This PDF is locked. Enter its password.",
  wrong_password: "That password doesn't open this PDF",
  damaged: "This PDF is damaged and can't be shown",
};

export class PdfPreviewError extends Error {
  readonly code: PdfErrorCode;
  constructor(code: PdfErrorCode) {
    super(MESSAGES[code]);
    this.name = "PdfPreviewError";
    this.code = code;
  }
}

type Job = {
  request: Request;
  resolve: (result: PdfInfo | ImageBitmap) => void;
  reject: (error: Error) => void;
};

const jobs = new Map<number, Job>();
const docs = new WeakMap<File, number>();
const damaged = new WeakSet<File>();
let lastId = 0;
let worker: Worker | undefined;
let hang: ReturnType<typeof setTimeout> | undefined;

const docOf = (file: File) => {
  const doc = docs.get(file) ?? ++lastId;
  docs.set(file, doc);
  return doc;
};

const take = (id: number) => {
  const job = jobs.get(id);
  jobs.delete(id);
  return job;
};

/** Starts over without the file that broke the worker. The other requests are sent again. */
function restart(culprit: number) {
  clearTimeout(hang);
  worker?.terminate();
  worker = undefined;
  const file = jobs.get(culprit)?.request.file;
  if (file) damaged.add(file);
  for (const [id, job] of jobs) {
    if (job.request.file === file)
      take(id)?.reject(new PdfPreviewError("damaged"));
    else getWorker().postMessage(job.request);
  }
}

function receive(response: Response) {
  clearTimeout(hang);
  const { id } = response;
  switch (response.kind) {
    case "start":
      hang = setTimeout(restart, HANG_MS, id);
      break;
    case "done":
      take(id)?.resolve(response.result);
      break;
    case "failed":
      take(id)?.reject(
        response.code === "unavailable"
          ? new Error("The preview couldn't be loaded")
          : new PdfPreviewError(response.code),
      );
      break;
    case "crash":
      restart(id);
      break;
  }
}

/** The worker's own script didn't load. */
function lose() {
  clearTimeout(hang);
  worker?.terminate();
  worker = undefined;
  for (const id of jobs.keys())
    take(id)?.reject(new Error("The preview couldn't be loaded"));
}

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }: MessageEvent<Response>) => receive(data);
    worker.onerror = lose;
  }
  return worker;
}

type Ask =
  Pick<InfoRequest, "kind"> | Pick<RenderRequest, "kind" | "page" | "width">;

function ask(file: File, password: string, what: Ask) {
  return new Promise<PdfInfo | ImageBitmap>((resolve, reject) => {
    if (damaged.has(file)) {
      reject(new PdfPreviewError("damaged"));
      return;
    }
    const id = ++lastId;
    const request: Request = { id, doc: docOf(file), file, password, ...what };
    jobs.set(id, { request, resolve, reject });
    getWorker().postMessage(request);
  });
}

export function pdfInfo(file: File, password = ""): Promise<PdfInfo> {
  return ask(file, password, { kind: "info" }) as Promise<PdfInfo>;
}

/** `page` counts from 0, `width` is in device pixels. */
export function renderPdfPage(
  file: File,
  page: number,
  width: number,
  password = "",
): Promise<ImageBitmap> {
  const what = { kind: "render", page, width: Math.round(width) } as const;
  return ask(file, password, what) as Promise<ImageBitmap>;
}
