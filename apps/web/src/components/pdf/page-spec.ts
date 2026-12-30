import { plural } from "@/lib/utils";

const isNumber = (text: string) => /^\d+$/.test(text);

function readRange(part: string, total: number): number[] | string {
  const [from = "", to = "", ...more] = part.split("-").map((s) => s.trim());
  const isRange = part.includes("-");
  const wrong =
    more.length > 0 ||
    (from === "" && to === "") ||
    [from, to].some((s) => s !== "" && !isNumber(s));
  if (wrong) return `"${part}" isn't a page. Use numbers like 1-3, 5`;
  const start = from === "" ? 1 : Number(from);
  const end = isRange ? (to === "" ? total : Number(to)) : start;
  const missing = [start, end].find((n) => n < 1 || n > total);
  if (missing !== undefined)
    return `There is no page ${missing}, this PDF has ${plural(total, "page")}`;
  const step = start <= end ? 1 : -1;
  return Array.from(
    { length: Math.abs(end - start) + 1 },
    (_, i) => start - 1 + i * step,
  );
}

/** `1-3, 5` as one list of 0-based pages per comma part. Reads the same syntax as the engine. */
export function parseParts(spec: string, total: number) {
  const parts: number[][] = [];
  let error: string | null = null;
  for (const part of spec.split(",").map((s) => s.trim())) {
    if (!part) continue;
    const pages = readRange(part, total);
    if (typeof pages === "string") error ??= pages;
    else parts.push(pages);
  }
  return { parts, error };
}

export const formatPart = (part: number[]) => {
  const first = part[0]! + 1;
  const last = part.at(-1)! + 1;
  return first === last ? `${first}` : `${first}-${last}`;
};

/** 0-based pages in ascending order → `1-3, 5`. */
export function formatPages(pages: Iterable<number>) {
  const runs: number[][] = [];
  for (const page of [...pages].sort((a, b) => a - b)) {
    const run = runs.at(-1);
    if (run && run.at(-1) === page - 1) run.push(page);
    else runs.push([page]);
  }
  return runs.map(formatPart).join(", ");
}

/** The pages picked by name. Empty when the field is empty, which every tool reads as all pages. */
export const pickedPages = (spec: string, total: number) =>
  new Set(parseParts(spec, total).parts.flat());

export const isChosen = (picked: Set<number>, page: number) =>
  picked.size === 0 || picked.has(page);

export const countChosen = (picked: Set<number>, total: number) =>
  picked.size || total;
