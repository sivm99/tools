import { queryOptions } from "@tanstack/react-query";

import type { Intake } from "@/components/workbench/drop-zone";
import { stem } from "@/lib/utils";
import type { FileItem } from "@/stores/files-store";

import { sizeOf } from "./svg-size";
import { parseSvg, SvgError, writeSvg } from "./xml";

export const svgFile = (text: string, name: string) =>
  new File([text], `${stem(name) || "drawing"}.svg`, { type: "image/svg+xml" });

/** Checks it can be read, and adds the namespaces that code copied from a page lacks. */
export function toSvgFile(text: string, name: string) {
  const root = parseSvg(text);
  const complete =
    text.includes("http://www.w3.org/2000/svg") &&
    (!text.includes("xlink:") || text.includes("xmlns:xlink"));
  return svgFile(complete ? text.trim() : writeSvg(root), name);
}

/** The SVG inside a longer piece of code. */
export function findSvg(text: string) {
  const start = text.search(/<svg[\s>]/i);
  const end = text.toLowerCase().lastIndexOf("</svg>");
  if (start < 0)
    throw new SvgError("There is no SVG in this. It should start with <svg.");
  return text.slice(start, end < start ? undefined : end + 6);
}

export const svgIntake = (max = 30): Intake => ({
  pool: "svg",
  accept: ".svg,image/svg+xml",
  max,
  what: max === 1 ? "an SVG" : "SVGs",
  prepare: async (file) => toSvgFile(await file.text(), file.name),
});

/** The file as text and as a tree. Kept, so moving a slider doesn't read it again. */
export const svgQuery = (item: Pick<FileItem, "id" | "file"> | undefined) =>
  queryOptions({
    queryKey: ["svg", "read", item?.id],
    queryFn: async () => {
      const text = await item!.file.text();
      const root = parseSvg(text);
      return { text, root, size: sizeOf(root) };
    },
    enabled: !!item,
  });
