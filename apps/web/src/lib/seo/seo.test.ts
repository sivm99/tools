import { expect, test } from "bun:test";

import { ALL_TOOLS, SECTIONS } from "@/lib/catalog";

import { aboutTool } from "./about";
import { HEADS } from "./heads";
import { graphOf } from "./structured";

const paths = [
  ...new Set([
    "/",
    ...SECTIONS.map(({ id }) => `/${id}`),
    ...ALL_TOOLS.map((tool) => tool.path),
  ]),
];

test("every page has its own title and description, short enough to be shown whole", () => {
  expect(Object.keys(HEADS).toSorted()).toEqual(paths.toSorted());
  const wrong = Object.entries(HEADS).filter(
    ([, [title, about]]) =>
      title.length > 60 || about.length < 110 || about.length > 160,
  );
  expect(
    wrong.map(([path, [title, about]]) => [path, title.length, about.length]),
  ).toEqual([]);
  expect(new Set(Object.values(HEADS).flat()).size).toBe(paths.length * 2);
});

test("every tool answers questions of its own, and says who made it", () => {
  for (const { path } of ALL_TOOLS) {
    const questions = aboutTool(path)!.questions.map(([question]) => question);
    if (path !== "/links/shorten")
      expect(questions.length, path).toBeGreaterThan(4);
    expect(new Set(questions).size).toBe(questions.length);
    expect(JSON.stringify(graphOf(path))).toContain(
      '"author":{"@id":"https://hishivam.com/#person"}',
    );
  }
});
