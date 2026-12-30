import { SECTIONS } from "@/lib/catalog";

import { fieldsOf } from "./keys";
import type { HelpTexts, ToolTopic, Topic } from "./types";

export type Entry = { id: string; path: string; topic: ToolTopic | Topic };
export type ToolHelp = {
  path: string;
  name: string;
  topic: ToolTopic | undefined;
  fields: (Entry & { topic: Topic })[];
};

/** A tool with its settings, in the order the page shows them. */
function toolHelp(texts: HelpTexts, path: string, name: string): ToolHelp {
  const own = Object.keys(texts.fields)
    .filter((key) => key.startsWith(`${path}#`))
    .map((key) => key.slice(path.length + 1));
  const listed = fieldsOf(path);
  const names = [...listed, ...own.filter((field) => !listed.includes(field))];
  return {
    path,
    name,
    topic: texts.tools[path],
    fields: names.flatMap((field) => {
      const id = `${path}#${field}`;
      const topic = texts.fields[id] ?? texts.fields[`#${field}`];
      return topic ? [{ id, path, topic }] : [];
    }),
  };
}

/** The whole guide, by section. Tools without any help are left out. */
export const guideOf = (texts: HelpTexts) =>
  SECTIONS.map(({ id, name, tools }) => ({
    id,
    name,
    tools: tools
      .map((tool) => toolHelp(texts, tool.path, tool.name))
      .filter((tool) => tool.topic || tool.fields.length),
  })).filter((section) => section.tools.length);

/** One flat list. What several tools share is in it once. */
export function entriesOf(texts: HelpTexts): Entry[] {
  const seen = new Set<Topic>();
  return guideOf(texts)
    .flatMap((section) => section.tools)
    .flatMap(({ path, topic, fields }): Entry[] => [
      ...(topic ? [{ id: path, path, topic }] : []),
      ...fields.filter((entry) => {
        if (seen.has(entry.topic)) return false;
        seen.add(entry.topic);
        return true;
      }),
    ]);
}

const textOf = ({ topic, path }: Entry) =>
  `${Object.values(topic).flat().join(" ")} ${path}`.toLowerCase();

/** Every typed word has to appear; entries with it in their title come first. */
export function searchEntries(entries: Entry[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const inTitle = ({ topic }: Entry) =>
    words.every((word) => topic.title.toLowerCase().includes(word));
  const hits = entries.filter((entry) => {
    const text = textOf(entry);
    return words.every((word) => text.includes(word));
  });
  return [...hits.filter(inTitle), ...hits.filter((entry) => !inTitle(entry))];
}
