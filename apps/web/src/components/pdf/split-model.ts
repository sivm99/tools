import { formatPart, parseParts } from "./page-spec";

const everyPage = (total: number) => Array.from({ length: total }, (_, i) => i);

const readParts = (ranges: string, total: number) => {
  const { parts } = parseParts(ranges, total);
  return parts.length ? parts : [everyPage(total)];
};

/** One part with every page is where you start, so it is written as nothing. */
const writeParts = (parts: number[][], total: number) =>
  parts.length === 1 && parts[0]!.length === total
    ? ""
    : parts.map(formatPart).join(", ");

export function partsOf(
  mode: "ranges" | "every" | "single",
  ranges: string,
  every: number,
  total: number,
) {
  if (mode === "ranges") return readParts(ranges, total);
  const size = mode === "single" ? 1 : Math.max(1, every);
  return Array.from({ length: Math.ceil(total / size) }, (_, i) =>
    everyPage(total).slice(i * size, (i + 1) * size),
  );
}

/** Which part each page goes to, or -1 when it goes nowhere. */
export function partByPage(parts: number[][], total: number) {
  const owner = new Array<number>(total).fill(-1);
  for (const [part, pages] of parts.entries())
    for (const page of pages) if (owner[page] === -1) owner[page] = part;
  return owner;
}

/** Cuts after `page`, or joins the two sides when there is a cut already. */
export function cutAt(ranges: string, page: number, total: number) {
  const parts = readParts(ranges, total);
  const whole = parts.findIndex(
    (p) => p.includes(page) && p.includes(page + 1),
  );
  if (whole >= 0) {
    const part = parts[whole]!.toSorted((a, b) => a - b);
    const at = part.indexOf(page) + 1;
    return writeParts(
      parts.toSpliced(whole, 1, part.slice(0, at), part.slice(at)),
      total,
    );
  }
  const left = parts.findIndex((p) => p.includes(page));
  const right = parts.findIndex((p) => p.includes(page + 1));
  if (left < 0 || right < 0) return ranges;
  const joined = [...parts[left]!, ...parts[right]!].sort((a, b) => a - b);
  return writeParts(
    parts.with(left, joined).filter((_, i) => i !== right),
    total,
  );
}

/** Takes a page out of the result, or puts it back as a part of its own. */
export function leaveOut(ranges: string, page: number, total: number) {
  const parts = readParts(ranges, total);
  const has = parts.some((p) => p.includes(page));
  const next = has
    ? parts.flatMap((part) => {
        const at = part.indexOf(page);
        if (at < 0) return [part];
        return [part.slice(0, at), part.slice(at + 1)].filter((p) => p.length);
      })
    : [...parts, [page]].sort((a, b) => a[0]! - b[0]!);
  return next.length ? writeParts(next, total) : ranges;
}
