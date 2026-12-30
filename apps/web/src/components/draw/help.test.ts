import { expect, test } from "bun:test";

import texts from "@/lib/help/topics/draw";

const root = new URL(".", import.meta.url).pathname;

test("every question mark on the page has its text, and every text its question mark", async () => {
  const used = new Set<string>();
  for await (const file of new Bun.Glob("**/*.tsx").scan(root)) {
    const code = await Bun.file(root + file).text();
    for (const [, name] of code.matchAll(/topic="\/draw#(\w+)"/g))
      used.add(`/draw#${name}`);
    for (const [, name] of code.matchAll(/\bhelp="(\w+)"/g))
      used.add(`/draw#${name}`);
  }
  expect([...used].toSorted()).toEqual(Object.keys(texts.fields).toSorted());
});
