import { useState } from "react";
import { toast } from "sonner";

import { plural } from "@/lib/utils";

import { announce } from "./announce";
import {
  blankAfter,
  move,
  parseOrder,
  removeAt,
  repeatAt,
  type Slot,
  slotIds,
  turnAt,
  writeOrder,
} from "./organize-model";

const MAX_SPEC = 12_000;

/** Editing a page order. The order itself is `spec`, from the URL; only the selection and undo steps live here. */
export function useOrganize(
  spec: string,
  total: number,
  onChange: (spec: string) => void,
) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const slots = parseOrder(spec, total);
  const ids = slotIds(slots);
  const chosen = new Set(ids.flatMap((id, i) => (selected.has(id) ? [i] : [])));

  const commit = (next: Slot[], keep: Iterable<number>, said: string) => {
    const text = writeOrder(next, total);
    if (text.length > MAX_SPEC) {
      toast.error("That's too many changes for one go. Save, then carry on.");
      return;
    }
    const names = slotIds(next);
    setPast([...past, spec]);
    setFuture([]);
    setSelected(new Set([...keep].map((i) => names[i]!)));
    onChange(text);
    announce(said);
  };
  const step = (from: string[], to: string[], isUndo: boolean) => {
    const text = from.at(-1);
    if (text === undefined) return;
    const [setFrom, setTo] = isUndo
      ? [setPast, setFuture]
      : [setFuture, setPast];
    setFrom(from.slice(0, -1));
    setTo([...to, spec]);
    setSelected(new Set());
    onChange(text);
    announce(isUndo ? "Undone" : "Done again");
  };

  return {
    slots,
    ids,
    chosen,
    selected,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo: () => step(past, future, true),
    redo: () => step(future, past, false),
    select: (names: Iterable<string>) => setSelected(new Set(names)),
    toggle: (at: number, isRange: boolean) => {
      const next = new Set(selected);
      const id = ids[at]!;
      if (isRange && chosen.size) {
        const near = [...chosen].toSorted(
          (a, b) => Math.abs(a - at) - Math.abs(b - at),
        )[0]!;
        const [from, to] = near < at ? [near, at] : [at, near];
        for (const name of ids.slice(from, to + 1)) next.add(name);
      } else if (!next.delete(id)) next.add(id);
      setSelected(next);
    },
    turn: (at: Set<number>, degrees: number) =>
      commit(turnAt(slots, at, degrees), chosen, "Turned"),
    remove: (at: Set<number>) => {
      const next = removeAt(slots, at);
      if (!next.some(({ page }) => page !== null)) {
        toast.error("At least one page has to stay.");
        return;
      }
      const stay = slots.flatMap((_, i) => (at.has(i) ? [] : [i]));
      commit(
        next,
        stay.flatMap((old, i) => (chosen.has(old) ? [i] : [])),
        `${plural(at.size, "page")} deleted`,
      );
    },
    repeat: (at: Set<number>) =>
      commit(repeatAt(slots, at), [], `${plural(at.size, "page")} repeated`),
    addBlank: (at: Set<number>) => {
      const last = at.size ? Math.max(...at) : slots.length - 1;
      commit(blankAfter(slots, last), [last + 1], "Blank page added");
    },
    reorder: (names: string[]) => {
      const from = new Map(ids.map((id, i) => [id, i]));
      const order = names.map((id) => from.get(id)!);
      commit(
        order.map((i) => slots[i]!),
        order.flatMap((old, i) => (chosen.has(old) ? [i] : [])),
        "Moved",
      );
    },
    shift: (at: Set<number>, by: number) => {
      const first = Math.min(...at);
      const names = ids.filter((_, i) => at.has(i));
      const order = move(ids, names, first + by).map((id) => ids.indexOf(id));
      if (order.every((old, i) => old === i)) return;
      commit(
        order.map((i) => slots[i]!),
        order.flatMap((old, i) => (at.has(old) ? [i] : [])),
        `Moved to place ${Math.max(1, first + by + 1)}`,
      );
    },
    reset: () => commit(parseOrder("", total), [], "Back to the original"),
  };
}
