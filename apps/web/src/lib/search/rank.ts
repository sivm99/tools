/** Something a search can find: words in its title count most, then its other names, then its description. */
export type Findable = { title: string; words?: string; about?: string };

const SMALL_WORDS = new Set(
  "a an the to of in on is are i my me do does how what where when can it for and or see find show open go want need you your we with into from make get".split(
    " ",
  ),
);

export const split = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/\bwi-fi\b/g, "wifi")
    .replace(/(\d)(kb|mb|px|cm|mm)\b/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** The words that say something. While only a letter or a small word is there, those. */
export function wordsOf(text: string) {
  const all = split(text);
  const telling = all.filter(
    (w) => (w.length > 1 || /\d/.test(w)) && !SMALL_WORDS.has(w),
  );
  return telling.length ? telling : all;
}

/** Whether `a` becomes `b` within `most` slips: a letter missing, extra, wrong or swapped with its neighbour. */
export function within(a: string, b: string, most: number) {
  if (Math.abs(a.length - b.length) > most) return false;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let n = Math.min(
        last[j]! + 1,
        row[j - 1]! + 1,
        last[j - 1]! + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        n = Math.min(n, before[j - 2]! + 1);
      row.push(n);
    }
    if (Math.min(...row) > most) return false;
    before = last;
    last = row;
  }
  return last[b.length]! <= most;
}

const slips = (length: number) => (length < 4 ? 0 : length < 8 ? 1 : 2);

/** How well a typed word fits a known one, from 0 to 1. */
function closeness(typed: string, known: string) {
  if (typed === known) return 1;
  if (/^\d+$/.test(typed)) return 0;
  // still being typed, or a longer form of it ("compressing")
  if (known.startsWith(typed)) return 0.85;
  if (
    known.length > 3 &&
    typed.startsWith(known) &&
    typed.length - known.length < 4
  )
    return 0.8;
  const most = slips(typed.length);
  if (!most || known.length < 4) return 0;
  if (within(typed, known, most)) return 0.55;
  return typed.length > 4 &&
    known.length > typed.length &&
    within(typed, known.slice(0, typed.length), 1)
    ? 0.45
    : 0;
}

const best = (typed: string, known: string[]) =>
  known.reduce((most, word) => Math.max(most, closeness(typed, word)), 0);

const splits = new WeakMap<
  Findable,
  Record<"title" | "names" | "about", string[]>
>();

/** Split once per entry: a search ranks them all again on every letter. */
function partsOf(one: Findable) {
  const known = splits.get(one);
  if (known) return known;
  const parts = {
    title: split(one.title),
    names: split(one.words ?? ""),
    about: split(one.about ?? ""),
  };
  splits.set(one, parts);
  return parts;
}

function score(asked: string[], phrase: string, one: Findable) {
  const { title, names, about } = partsOf(one);
  const sum = asked.reduce(
    (n, w) =>
      n + Math.max(best(w, title) * 4, best(w, names) * 3, best(w, about)),
    0,
  );
  return sum && title.join(" ").startsWith(phrase) ? sum + 3 : sum;
}

/**
 * The entries that fit the words, best first. Forgives typos and half-typed words; what fits far
 * worse than the best is left out. `extra` lifts one among those that fit.
 */
export function rank<T extends Findable>(
  entries: readonly T[],
  text: string,
  limit: number,
  extra: (entry: T) => number = () => 0,
): T[] {
  const asked = wordsOf(text);
  if (!asked.length) return [];
  const phrase = split(text).join(" ");
  const scored = entries
    .map((entry) => ({ entry, n: score(asked, phrase, entry) }))
    .filter((s) => s.n > 1);
  const least = scored.reduce((most, s) => Math.max(most, s.n), 0) * 0.45;
  return scored
    .filter((s) => s.n >= least)
    .map((s) => ({ ...s, n: s.n + extra(s.entry) }))
    .toSorted((a, b) => b.n - a.n)
    .slice(0, limit)
    .map((s) => s.entry);
}

const pairs = (word: string) =>
  new Set(
    Array.from({ length: word.length - 1 }, (_, i) => word.slice(i, i + 2)),
  );

function alike(a: string, b: string) {
  const [one, other] = [pairs(a), pairs(b)];
  const shared = one.intersection(other).size;
  return (2 * shared) / (one.size + other.size || 1);
}

const USUAL = ["merge", "resize", "UPI"];

/** Known words that look like what was typed, for when nothing fits. */
export function nearWords(entries: readonly Findable[], text: string) {
  const known = new Set(
    entries.flatMap((entry) => {
      const { title, names } = partsOf(entry);
      return [...title, ...names].filter((w) => w.length > 2 && !/\d/.test(w));
    }),
  );
  const near = [...known]
    .map((word) => ({
      word,
      n: Math.max(...wordsOf(text).map((typed) => alike(typed, word)), 0),
    }))
    .filter(({ n }) => n >= 0.35)
    .toSorted((a, b) => b.n - a.n)
    .slice(0, 3)
    .map(({ word }) => word);
  return near.length ? near : USUAL;
}
