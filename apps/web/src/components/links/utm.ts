import { z } from "zod";

import { toUrl } from "@/components/qr/content/fields";

import { pairsOf, takeApart } from "./parts";

const text = z.string().max(120).default("");
export const TAGS = [
  "source",
  "medium",
  "campaign",
  "term",
  "content",
] as const;
export type Tag = (typeof TAGS)[number];

export const zUtm = z.object({
  url: z.string().max(2048).default(""),
  source: text,
  medium: text,
  campaign: text,
  term: text,
  content: text,
  tidy: z.boolean().default(true),
});
export type Utm = z.infer<typeof zUtm>;

export const PLACES: { name: string; source: string; medium: string }[] = [
  { name: "WhatsApp", source: "whatsapp", medium: "chat" },
  { name: "Instagram", source: "instagram", medium: "social" },
  { name: "Email", source: "newsletter", medium: "email" },
  { name: "Google Ads", source: "google", medium: "cpc" },
  { name: "Meta ads", source: "facebook", medium: "paid_social" },
  { name: "Printed QR", source: "qr", medium: "print" },
];

const NOTES: Record<Tag, string> = {
  source: "Where the link is",
  medium: "What kind of place",
  campaign: "What it is for",
  term: "The ad's keyword",
  content: "Which version",
};

export const tidyTag = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, "_");

/** The link with its tags. What it already had stays; tags of the same name are replaced. */
export function tagLink(values: Utm) {
  const base = toUrl(values.url);
  if (!base) return null;
  const tags = TAGS.map((tag) => ({
    name: `utm_${tag}`,
    value: values.tidy ? tidyTag(values[tag]) : values[tag].trim(),
  })).filter(({ value }) => value);
  const names = new Set(tags.map(({ name }) => name));
  const url = new URL(base);
  url.search = [
    ...pairsOf(url.search)
      .filter(({ name }) => !names.has(name.toLowerCase()))
      .map(({ raw }) => raw),
    ...tags.map(({ name, value }) => `${name}=${encodeURIComponent(value)}`),
  ].join("&");
  const parts = takeApart(url, ({ name }) =>
    names.has(name)
      ? { tone: "added", note: NOTES[name.slice(4) as Tag] }
      : { tone: "plain", note: "Was already there" },
  );
  return {
    url: parts.map((part) => part.text).join(""),
    parts,
    tags: tags.length,
  };
}
