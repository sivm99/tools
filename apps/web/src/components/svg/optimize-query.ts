import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { FileItem } from "@/stores/files-store";

import { svgFile } from "./svg-file";
import { sizeOf } from "./svg-size";
import { parseSvg, SvgError } from "./xml";

export type OptimizeOptions = {
  precision: number;
  viewBox: boolean;
  ids: boolean;
  merge: boolean;
  fluid: boolean;
  scripts: boolean;
  pretty: boolean;
};
export type OptimizeRequest = {
  id: number;
  text: string;
  options: OptimizeOptions;
};
type Done = { text: string; gzip: { before: number; after: number } };
export type OptimizeReply = { id: number } & (Done | { error: string });

const waiting = new Map<number, PromiseWithResolvers<Done>>();
let worker: Worker | null = null;
let count = 0;

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./optimize.worker.ts", import.meta.url), {
    type: "module",
  });
  worker.addEventListener(
    "message",
    ({ data }: MessageEvent<OptimizeReply>) => {
      const job = waiting.get(data.id);
      waiting.delete(data.id);
      if ("error" in data) job?.reject(new SvgError(data.error));
      else job?.resolve(data);
    },
  );
  worker.addEventListener("error", () => {
    for (const job of waiting.values())
      job.reject(
        new SvgError(
          "The cleaner didn't start. Reload the page and try again.",
        ),
      );
    waiting.clear();
    worker = null;
  });
  return worker;
}

function optimize(text: string, options: OptimizeOptions) {
  const id = ++count;
  const job = Promise.withResolvers<Done>();
  waiting.set(id, job);
  getWorker().postMessage({ id, text, options } satisfies OptimizeRequest);
  return job.promise;
}

export const optimizeQuery = (
  item: FileItem | undefined,
  options: OptimizeOptions,
) =>
  queryOptions({
    queryKey: ["svg", "optimize", item?.id, options],
    queryFn: async () => {
      const { text, gzip } = await optimize(await item!.file.text(), options);
      return { text, gzip, file: svgFile(text, item!.file.name) };
    },
    enabled: !!item,
    placeholderData: keepPreviousData,
  });

const TIDY: OptimizeOptions = {
  precision: 2,
  viewBox: true,
  ids: true,
  merge: true,
  fluid: false,
  scripts: false,
  pretty: false,
};

/** The drawing as a tree to make code from, cleaned first unless someone wants it untouched. */
export const codeSourceQuery = (item: FileItem | undefined, tidy: boolean) =>
  queryOptions({
    queryKey: ["svg", "code", item?.id, tidy],
    queryFn: async () => {
      const text = await item!.file.text();
      const root = parseSvg(tidy ? (await optimize(text, TIDY)).text : text);
      return { root, size: sizeOf(root) };
    },
    enabled: !!item,
    placeholderData: keepPreviousData,
  });
