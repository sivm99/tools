export type Turn = 0 | 90 | 180 | 270;
/** `page` is 0-based; a blank page has none. */
export type Slot = { page: number | null; turn: Turn };

const toTurn = (degrees: number) => (((degrees % 360) + 360) % 360) as Turn;

/** The `pages` option as a list. Pages this file doesn't have are skipped. */
export function parseOrder(spec: string, total: number): Slot[] {
  const asIs = Array.from({ length: total }, (_, page): Slot => ({
    page,
    turn: 0,
  }));
  if (!spec) return asIs;
  const slots = spec
    .split(",")
    .map((part): Slot => {
      if (part === "b") return { page: null, turn: 0 };
      const [page, turn = "0"] = part.split("r");
      return { page: Number(page) - 1, turn: toTurn(Number(turn)) };
    })
    .filter(({ page }) => page === null || (page >= 0 && page < total));
  return slots.length ? slots : asIs;
}

/** Empty when nothing changed. */
export function writeOrder(slots: Slot[], total: number) {
  const same =
    slots.length === total &&
    slots.every(({ page, turn }, i) => page === i && turn === 0);
  if (same) return "";
  return slots
    .map(({ page, turn }) =>
      page === null ? "b" : `${page + 1}${turn ? `r${turn}` : ""}`,
    )
    .join(",");
}

/** A name for each slot that survives reordering: page and how many times it was seen before. */
export function slotIds(slots: Slot[]) {
  const seen = new Map<number | null, number>();
  return slots.map(({ page }) => {
    const n = seen.get(page) ?? 0;
    seen.set(page, n + 1);
    return `${page ?? "b"}.${n}`;
  });
}

export const turnAt = (slots: Slot[], at: Set<number>, degrees: number) =>
  slots.map((slot, i) =>
    at.has(i) && slot.page !== null
      ? { ...slot, turn: toTurn(slot.turn + degrees) }
      : slot,
  );

export const removeAt = (slots: Slot[], at: Set<number>) =>
  slots.filter((_, i) => !at.has(i));

export const repeatAt = (slots: Slot[], at: Set<number>) =>
  slots.flatMap((slot, i) => (at.has(i) ? [slot, slot] : [slot]));

export const blankAfter = (slots: Slot[], at: number) =>
  slots.toSpliced(at + 1, 0, { page: null, turn: 0 });

/** Takes `picked` out of the list and puts them back together at `to`. */
export function move<T>(list: T[], picked: T[], to: number) {
  const rest = list.filter((item) => !picked.includes(item));
  return rest.toSpliced(
    Math.min(Math.max(0, to), rest.length),
    0,
    ...list.filter((item) => picked.includes(item)),
  );
}
