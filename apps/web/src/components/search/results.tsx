import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { CircleQuestionMark, Layers, Search } from "lucide-react";
import { useDeferredValue, useMemo } from "react";

import { findTool, sectionOf } from "@/lib/catalog";
import { helpEntries, openHelp } from "@/lib/help";
import { findEntries, type Place, PLACES, startLists } from "@/lib/search/find";
import { nearWords, rank } from "@/lib/search/rank";
import { useSearch } from "@/stores/search-store";
import { useUsed } from "@/stores/used-store";

import { actionsFor } from "./actions";
import { type Entry, Row } from "./result-row";

type Group = { label: string; items: Entry[] };

const asEntry = (place: Place): Entry => ({
  ...place,
  section: sectionOf(place.path)?.id,
  icon: findTool(place.path)?.icon ?? sectionOf(place.path)?.icon ?? Layers,
});
const PLACE_ENTRIES = PLACES.map(asEntry);

const suggestion = (word: string): Entry => ({
  id: `try:${word}`,
  title: word,
  about: "Search for this instead.",
  icon: Search,
  stays: true,
  run: () => useSearch.getState().type(word),
});

function useAnswers(): Entry[] {
  const { data } = useQuery({
    queryKey: ["help-entries"],
    queryFn: helpEntries,
  });
  return useMemo(
    () =>
      (data ?? []).map(({ id, title, about, path }) => ({
        id: `help:${id}`,
        title,
        about,
        words: findTool(path)?.name,
        section: sectionOf(path)?.id,
        icon: CircleQuestionMark,
        run: () => openHelp(id),
      })),
    [data],
  );
}

function useGroups(): { groups: Group[]; found: boolean } {
  const text = useDeferredValue(useSearch((s) => s.text)).trim();
  const uses = useUsed((s) => s.used);
  const path = useLocation({ select: (l) => l.pathname });
  const answers = useAnswers();
  const actions = useMemo(() => actionsFor(path), [path]);
  const entries = [...PLACE_ENTRIES, ...actions];

  if (!text) {
    const { recent, most, rest } = startLists(
      [...entries, ...answers],
      uses,
      path,
    );
    const popular = PLACES.filter((p) => p.popular).map((p) => p.id);
    return {
      found: true,
      groups: [
        { label: "Recent", items: recent },
        { label: "Most used", items: most },
        {
          label: "Popular",
          items: rest.filter(({ id }) => popular.includes(id)),
        },
        {
          label: "Sections",
          items: rest.filter(
            ({ id }) => id.startsWith("section:") || id === "tool:/draw",
          ),
        },
        {
          label: "Do something",
          items: rest.filter(({ id }) => id.startsWith("do:")),
        },
      ],
    };
  }
  const best = findEntries(entries, text, uses).map((e) =>
    "icon" in e ? e : asEntry(e),
  );
  const explained = rank(answers, text, 4);
  const found = best.length + explained.length > 0;
  return {
    found,
    groups: [
      { label: "Best matches", items: best },
      { label: "Answers", items: explained },
      {
        label: "Did you mean",
        items: found ? [] : nearWords(entries, text).map(suggestion),
      },
    ],
  };
}

export default function Results() {
  const { groups, found } = useGroups();
  let index = 0;
  return (
    <>
      <p
        role="status"
        className={found ? "sr-only" : "px-4 pt-4 text-[15px] text-muted"}
      >
        {found
          ? `${groups.reduce((n, g) => n + g.items.length, 0)} results`
          : "Nothing fits that. Try a word for what you want to do."}
      </p>
      <div
        id="search-list"
        role="listbox"
        aria-label="Results"
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))] outline-none md:pb-2"
        // The field keeps the focus while a row is clicked.
        onMouseDown={(e) => e.preventDefault()}
        // Scrolling the list puts a phone's keyboard away, so all of it can be seen.
        onTouchMove={() => document.getElementById("search-field")?.blur()}
      >
        {groups
          .filter((g) => g.items.length)
          .map((g) => (
            <div key={g.label} role="group" aria-label={g.label}>
              <p
                aria-hidden
                className="px-3 pt-3 pb-1 text-[13px] font-medium text-muted"
              >
                {g.label}
              </p>
              {g.items.map((entry) => (
                <Row key={entry.id} entry={entry} index={index++} />
              ))}
            </div>
          ))}
      </div>
    </>
  );
}
