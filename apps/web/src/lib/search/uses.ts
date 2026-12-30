/** A tool or search result someone opened. `n` counts the times, and halves with every week since `at`. */
export type Use = { id: string; n: number; at: number };

const WEEK = 7 * 24 * 3600_000;
export const USES_KEPT = 40;

export const worth = (u: Use, now: number) =>
  u.n * 0.5 ** ((now - u.at) / WEEK);

/** The list with `id` opened once more: newest first. When it is full the least used one goes, never the one just opened. */
export function addUse(uses: readonly Use[], id: string, now: number): Use[] {
  const before = uses.find((u) => u.id === id);
  const n = 1 + (before ? worth(before, now) : 0);
  const others = uses.filter((u) => u.id !== id);
  if (others.length >= USES_KEPT) {
    const least = others.reduce((a, b) =>
      worth(b, now) < worth(a, now) ? b : a,
    );
    others.splice(others.indexOf(least), 1);
  }
  return [{ id, n: Math.round(n * 100) / 100, at: now }, ...others];
}
