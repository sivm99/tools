import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
  extend: { classGroups: { rounded: [{ rounded: ["panel", "control"] }] } },
});
export const cn = (...inputs: ClassValue[]) => merge(clsx(inputs));

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1000) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  return `${Number((kb / 1024).toFixed(kb < 10_240 ? 2 : 1))} MB`;
}

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`;

export const stem = (name: string) => name.replace(/\.[^.]+$/, "");

const urls = new WeakMap<Blob, string>();

/** One object URL per blob, for as long as the blob is around. */
export function blobUrl(blob: Blob) {
  let url = urls.get(blob);
  if (!url) {
    url = URL.createObjectURL(blob);
    urls.set(blob, url);
    released.register(blob, url);
  }
  return url;
}
const released = new FinalizationRegistry<string>((url) =>
  URL.revokeObjectURL(url),
);

export function download(file: File) {
  const link = document.createElement("a");
  link.href = blobUrl(file);
  link.download = file.name;
  link.click();
}
