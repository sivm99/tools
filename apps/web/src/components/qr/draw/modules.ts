import { num } from "./node";
import { type Grid, outlinePath } from "./outline";
import type { ModuleStyle } from "./style";

const each = (size: number, on: Grid, draw: (x: number, y: number) => string) =>
  Array.from({ length: size * size }, (_, i) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    return on(x, y) ? draw(x, y) : "";
  }).join("");

const circle = (cx: number, cy: number, r: number) =>
  `M${num(cx - r)} ${num(cy)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;

/** Runs of modules as one bar with round ends. */
function bars(size: number, on: Grid, upright: boolean) {
  const width = 0.78;
  const r = width / 2;
  const dark: Grid = upright ? (a, b) => on(b, a) : on;
  let path = "";
  for (let line = 0; line < size; line++)
    for (let from = 0; from < size; from++) {
      if (!dark(from, line)) continue;
      let to = from;
      while (dark(to + 1, line)) to++;
      const long = num(to + 1 - from - width);
      const [a, b] = [num(from + r), num(line + 0.5 - r)];
      path += upright
        ? `M${b} ${a}a${r} ${r} 0 0 1 ${width} 0v${long}a${r} ${r} 0 0 1 ${-width} 0z`
        : `M${a} ${b}h${long}a${r} ${r} 0 0 1 0 ${width}h${-long}a${r} ${r} 0 0 1 0 ${-width}z`;
      from = to;
    }
  return path;
}

/** All modules as one path, one module being one unit. */
export function modulePath(style: ModuleStyle, size: number, on: Grid) {
  switch (style) {
    case "square":
      return outlinePath(size, on, { outer: 0, inner: 0, join: false });
    case "rounded":
      return outlinePath(size, on, { outer: 0.5, inner: 0, join: false });
    case "liquid":
      return outlinePath(size, on, { outer: 0.5, inner: 0.5, join: true });
    case "dots":
      return each(size, on, (x, y) => circle(x + 0.5, y + 0.5, 0.44));
    case "diamond":
      return each(
        size,
        on,
        (x, y) => `M${x + 0.5} ${num(y - 0.08)}l.58.58-.58.58-.58-.58z`,
      );
    case "tiles":
      return each(
        size,
        on,
        (x, y) =>
          `M${num(x + 0.24)} ${num(y + 0.07)}h.52a.17.17 0 0 1 .17.17v.52a.17.17 0 0 1-.17.17h-.52a.17.17 0 0 1-.17-.17v-.52a.17.17 0 0 1 .17-.17z`,
      );
    case "bars-v":
      return bars(size, on, true);
    case "bars-h":
      return bars(size, on, false);
  }
}
