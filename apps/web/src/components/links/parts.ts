export type Tone = "plain" | "added" | "removed";
/** One piece of an address, as it is written and as it is explained. */
export type Part = {
  id: string;
  /** Its exact place in the address: all parts in a row are the whole address. */
  text: string;
  label: string;
  value: string;
  note?: string;
  tone: Tone;
};

export const readable = (value: string) => {
  try {
    return decodeURIComponent(value.replaceAll("+", " "));
  } catch {
    return value;
  }
};

export type Pair = { raw: string; name: string; value: string };

/** The parameters exactly as written: URLSearchParams would re-encode what it doesn't touch. */
export const pairsOf = (search: string): Pair[] =>
  search
    .replace(/^\?/, "")
    .split("&")
    .filter(Boolean)
    .map((raw) => {
      const at = raw.indexOf("=");
      return {
        raw,
        name: readable(at < 0 ? raw : raw.slice(0, at)),
        value: at < 0 ? "" : readable(raw.slice(at + 1)),
      };
    });

/** Pulls an address apart. `describe` says what is special about a parameter. */
export function takeApart(
  url: URL,
  describe: (pair: Pair) => Pick<Part, "tone" | "note">,
): Part[] {
  const { protocol, host, pathname, search, hash } = url;
  const path = pathname === "/" && !search && !hash ? "" : pathname;
  return [
    {
      id: "site",
      text: `${protocol}//${host}`,
      label: "Site",
      value: host,
      tone: "plain",
    },
    ...(path
      ? [
          {
            id: "page",
            text: path,
            label: "Page",
            value: readable(path),
            tone: "plain",
          } as const,
        ]
      : []),
    ...pairsOf(search).map((pair, i) => ({
      id: `${i}-${pair.name}`,
      text: `${i ? "&" : "?"}${pair.raw}`,
      label: pair.name,
      value: pair.value,
      ...describe(pair),
    })),
    ...(hash
      ? [
          {
            id: "hash",
            text: hash,
            label: "Spot on the page",
            value: readable(hash.slice(1)),
            tone: "plain",
          } as const,
        ]
      : []),
  ];
}
