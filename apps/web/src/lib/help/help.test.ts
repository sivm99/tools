import { expect, test } from "bun:test";

import { ALL_TOOLS } from "@/lib/catalog";

import { entriesOf, guideOf, searchEntries } from "./entries";
import { fieldsOf, fieldTopic, pathsWithHelp, sharedFields } from "./keys";
import image from "./topics/image";
import links from "./topics/links";
import pdf from "./topics/pdf";
import qr from "./topics/qr";
import shared from "./topics/shared";
import svg from "./topics/svg";
import type { HelpTexts } from "./types";

const parts: HelpTexts[] = [shared, pdf, image, svg, qr, links];
const texts: HelpTexts = {
  tools: Object.assign({}, ...parts.map((part) => part.tools)),
  fields: Object.assign({}, ...parts.map((part) => part.fields)),
};
// Draw isn't a form; its help has its own test.
const tools = ALL_TOOLS.filter(({ section }) => section !== "draw");

/** Settings whose label says it all, or that only remember which tab is open. */
const NEED_NONE: Record<string, string[]> = {
  "/qr/create":
    "email subject body first last org job site address title details tab group".split(
      " ",
    ),
};
/** Boxes that are never in the URL, so no schema has them. */
const SECRET: Record<string, string[]> = {
  "/pdf/protect": ["password", "again"],
  "/qr/create": ["wifiPassword"],
};

/** The settings a tool's page really reads from its address. */
async function settingsOf(path: string) {
  const file = path.slice(1).replace("/", ".");
  const { Route } = (await import(`../../routes/${file}.tsx`)) as {
    Route: { options: { validateSearch?: (raw: object) => object } };
  };
  return Object.keys(Route.options.validateSearch?.({}) ?? {});
}

for (const { path } of tools)
  test(`${path}: the tool and each of its settings are explained`, async () => {
    expect(texts.tools[path]).toBeDefined();
    const settings = await settingsOf(path);
    const none = NEED_NONE[path] ?? [];
    const secret = SECRET[path] ?? [];
    const missing = settings.filter(
      (field) => !none.includes(field) && !fieldTopic(path, field),
    );
    expect(missing).toEqual([]);
    const gone = fieldsOf(path).filter(
      (field) => ![...settings, ...secret].includes(field),
    );
    expect(gone).toEqual([]);
  });

test("every key leads to a text and every text has a key", () => {
  const known = new Set(tools.map(({ path }) => path));
  for (const path of [...pathsWithHelp, ...Object.keys(texts.tools)])
    expect(known).toContain(path);
  for (const path of pathsWithHelp)
    for (const field of fieldsOf(path))
      expect(
        texts.fields[`${path}#${field}`] ?? texts.fields[`#${field}`],
        `${path}#${field}`,
      ).toBeDefined();
  for (const field of sharedFields)
    expect(texts.fields[`#${field}`]).toBeDefined();
  for (const key of Object.keys(texts.fields)) {
    const [path = "", field = ""] = key.split("#");
    expect(path ? fieldsOf(path) : sharedFields, key).toContain(field);
  }
});

test("a page finds the topic of a field by its name", () => {
  expect(fieldTopic("/image/compress/", "targetKb")).toBe(
    "/image/compress#targetKb",
  );
  expect(fieldTopic("/qr/create", "tab")).toBeNull();
  expect(fieldTopic("/", "constructor")).toBeNull();
});

test("the guide lists every tool, and shared help once in the flat list", () => {
  const listed = guideOf(texts).flatMap((section) => section.tools);
  expect(listed.map(({ path }) => path)).toEqual(tools.map((t) => t.path));
  const crop = listed.find(({ path }) => path === "/pdf/crop")!;
  expect(crop.fields.at(-1)!.id).toBe("/pdf/crop#pages");
  const entries = entriesOf(texts);
  expect(
    entries.filter(({ topic }) => topic === texts.fields["#pages"]),
  ).toHaveLength(1);
  expect(new Set(entries.map(({ id }) => id)).size).toBe(entries.length);
});

test("searching finds words anywhere, titles first", () => {
  const entries = entriesOf(texts);
  expect(searchEntries(entries, "watermark")[0]!.path).toBe("/pdf/watermark");
  expect(searchEntries(entries, "fbclid")[0]!.path).toBe("/links/clean");
  expect(searchEntries(entries, "zebra crossing")).toEqual([]);
});
