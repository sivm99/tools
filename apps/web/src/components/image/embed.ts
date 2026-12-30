import type { Size } from "./picture";

export async function dataUrl(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  // In parts, because a call can't take a million arguments.
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${blob.type};base64,${btoa(binary)}`;
}

export const EMBEDS = {
  uri: (url: string) => url,
  css: (url: string) => `background-image: url("${url}");`,
  html: (url: string, { width, height }: Size) =>
    `<img src="${url}" width="${width}" height="${height}" alt="">`,
  markdown: (url: string) => `![](${url})`,
};
