import { ALL_TOOLS, SECTIONS } from "@/lib/catalog";

import { type Findable, rank } from "./rank";
import { READY, sizeJob } from "./ready";
import { type Use, worth } from "./uses";

/** Something in the search that opens a page. */
export type Place = Findable & {
  id: string;
  about: string;
  path: string;
  search?: Record<string, string | number | boolean>;
  popular?: boolean;
};

export const PLACES: Place[] = [
  ...ALL_TOOLS.map(({ path, name, does, words }) => ({
    id: `tool:${path}`,
    title: name,
    about: does,
    words,
    path,
  })),
  ...SECTIONS.filter(({ tools }) => tools.length > 1).map(
    ({ id, name, does }) => ({
      id: `section:${id}`,
      title: `${name.replace(/s$/, "")} tools`,
      about: does,
      words: "all section",
      path: `/${id}`,
    }),
  ),
  ...READY.map((ready) => ({ ...ready, about: ready.about ?? "" })),
];

const LIMIT = 12;
const isSize = (id: string) => /^ready:.*-kb$|^ready:photo-under/.test(id);

/** What fits the words, best first. Of two close matches the one opened more often wins. */
export function findEntries<T extends Findable & { id: string }>(
  entries: readonly T[],
  text: string,
  uses: readonly Use[] = [],
  now = Date.now(),
): (T | Place)[] {
  const job = sizeJob(text);
  const isPdf = /pdf/i.test(text);
  const fitting =
    job || isPdf ? entries.filter(({ id }) => !isSize(id)) : entries;
  const often = new Map(uses.map((u) => [u.id, worth(u, now)]));
  const best: (T | Place)[] = rank(fitting, text, LIMIT, (e) =>
    Math.min(1, (often.get(e.id) ?? 0) / 4),
  );
  return job ? [{ ...job, about: job.about ?? "" }, ...best] : best;
}

const SHOWN = 5;

/** Before a word is typed: the last ones opened, then the ones opened most, each only once and never the page on screen. */
export function startLists<T extends { id: string }>(
  entries: readonly T[],
  uses: readonly Use[],
  here: string,
  now = Date.now(),
) {
  const left = new Map(entries.map((e) => [e.id, e]));
  left.delete(`tool:${here}`);
  const take = (some: readonly Use[]) => {
    const items: T[] = [];
    for (const { id } of some) {
      const entry = left.get(id);
      if (!entry || items.length === SHOWN) continue;
      left.delete(id);
      items.push(entry);
    }
    return items;
  };
  const recent = take(uses);
  const most = take(
    uses
      .filter((u) => worth(u, now) >= 1.5)
      .toSorted((a, b) => worth(b, now) - worth(a, now)),
  );
  return { recent, most, rest: [...left.values()] };
}
