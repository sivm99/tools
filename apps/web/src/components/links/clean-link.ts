import { toUrl } from "@/components/qr/content/fields";

import { pairsOf, type Part, takeApart } from "./parts";
import { innerLink, whyTracker } from "./trackers";

export type Cleaned = {
  /** What to share. */
  url: string;
  /** The address that was cleaned, piece by piece, removed ones included. */
  parts: Part[];
  removed: number;
  /** Sites that would only have passed you on. */
  unwrapped: string[];
  saved: number;
};

/** People paste whole messages: "Look at this! https://…" */
const findLink = (text: string) =>
  /https?:\/\/[^\s<>"]+/i.exec(text)?.[0].replace(/[).,!?'\]]+$/, "") ??
  toUrl(text);

/** Amazon puts its trackers, and the product's name, in the path. */
function shortPath(url: URL) {
  if (!/(^|\.)amazon\.[a-z.]+$/.test(url.hostname)) return url.pathname;
  const product = /\/(?:dp|gp\/product)\/([A-Z\d]{10})(?=\/|$)/i.exec(
    url.pathname,
  );
  return product ? `/dp/${product[1]}` : url.pathname.replace(/\/ref=.*$/, "");
}

/** Takes the trackers out of a link without opening it. Null when there is no link. */
export function cleanLink(text: string): Cleaned | null {
  const typed = findLink(text.trim());
  let url = typed ? URL.parse(typed) : null;
  if (!typed || !url) return null;

  const unwrapped: string[] = [];
  for (let inner = innerLink(url); inner && unwrapped.length < 5;) {
    unwrapped.push(url.hostname);
    url = inner;
    inner = innerLink(url);
  }

  const host = url.hostname;
  const parts = takeApart(url, ({ name }) => {
    const note = whyTracker(host, name);
    return note ? { tone: "removed", note } : { tone: "plain" };
  });

  const clean = new URL(url);
  const kept = pairsOf(url.search).filter(
    ({ name }) => !whyTracker(host, name),
  );
  clean.search = kept.map(({ raw }) => raw).join("&");
  const path = shortPath(url);
  let removed = parts.filter((part) => part.tone === "removed").length;
  if (path !== url.pathname) {
    clean.pathname = path;
    removed++;
    const page = parts.find((part) => part.id === "page");
    if (page) page.note = `Shortened to ${path}`;
  }
  if (/^#(xtor|utm_)/.test(url.hash)) {
    clean.hash = "";
    removed++;
    const hash = parts.find((part) => part.id === "hash")!;
    hash.tone = "removed";
    hash.note = "Says which campaign brought you";
  }
  const { href } = clean;
  const result =
    clean.pathname === "/" && !clean.search && !clean.hash
      ? href.slice(0, -1)
      : href;
  return {
    url: result,
    parts,
    removed,
    unwrapped,
    saved: Math.max(0, typed.length - result.length),
  };
}
