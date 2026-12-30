export type { HelpEntry, HelpTexts, Sketch, ToolTopic, Topic } from "./types";
import { helpStore } from "./store";
import type { HelpEntry, HelpTexts, ToolTopic, Topic } from "./types";

type Section = { default: HelpTexts };
const files: Record<string, () => Promise<Section>> = {
  shared: () => import("./topics/shared"),
  pdf: () => import("./topics/pdf"),
  image: () => import("./topics/image"),
  svg: () => import("./topics/svg"),
  qr: () => import("./topics/qr"),
  links: () => import("./topics/links"),
};
// A glob, because Draw's texts may not be there yet. Bun's tests have no glob.
const drawing =
  import.meta.env.SSR === false
    ? import.meta.glob<Section>("./topics/draw.ts")
    : {};
const drawTexts = drawing["./topics/draw.ts"];
if (drawTexts) files.draw = drawTexts;

const loading = new Map<string, Promise<HelpTexts>>();
const NOTHING: HelpTexts = { tools: {}, fields: {} };

/** One section's texts, or none when they can't be fetched; the next try asks again. */
function load(section: string) {
  const known = loading.get(section);
  if (known) return known;
  const file = files[section];
  if (!file) return Promise.resolve(NOTHING);
  const texts = file().then(
    ({ default: found }) => found,
    () => {
      loading.delete(section);
      return NOTHING;
    },
  );
  loading.set(section, texts);
  return texts;
}

let everything: Promise<HelpTexts> | null = null;

/** Every section in one. */
export function loadAll() {
  everything ??= Promise.all(Object.keys(files).map(load)).then((parts) => {
    if (parts.includes(NOTHING)) everything = null;
    return {
      tools: Object.assign({}, ...parts.map((p) => p.tools)),
      fields: Object.assign({}, ...parts.map((p) => p.fields)),
    } as HelpTexts;
  });
  return everything;
}

const found = new Map<string, Promise<ToolTopic | Topic | null>>();

/** `/image/compress` for a tool, `/image/compress#quality` for one of its settings. */
export function loadTopic(id: string) {
  const known = found.get(id);
  if (known) return known;
  const [path = "", field] = id.split("#");
  const topic = Promise.all([load(path.split("/")[1]!), load("shared")]).then(
    ([own, shared]) => {
      const text = field
        ? (own.fields[id] ?? shared.fields[`#${field}`])
        : own.tools[id];
      if (!text) found.delete(id);
      return text ?? null;
    },
  );
  found.set(id, topic);
  return topic;
}

/** Everything the guide can answer, for the ⌘K search. Give the id to `openHelp`. */
export async function helpEntries(): Promise<HelpEntry[]> {
  const [texts, { entriesOf }] = await Promise.all([
    loadAll(),
    import("./entries"),
  ]);
  return entriesOf(texts).map(({ id, topic, path }) => ({
    id,
    title: topic.title,
    about: topic.what,
    path,
  }));
}

/** Opens the guide, at one entry if an id is given. */
export function openHelp(id: string | null = null) {
  helpStore.setState({ at: id });
  const guide = document.getElementById("guide") as HTMLDialogElement | null;
  if (guide && !guide.open) guide.showModal();
}
