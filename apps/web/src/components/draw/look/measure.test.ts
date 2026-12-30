import { expect, test } from "bun:test";

import { wrap } from "./measure";

const letters = (text: string) => text.length;

test("words go to the next line when the line is full", () => {
  expect(wrap("one two three", 7, letters)).toEqual(["one two", "three"]);
  expect(wrap("a\n\nb", 9, letters)).toEqual(["a", "", "b"]);
});

test("a word longer than the line is broken", () => {
  expect(wrap("abcdefgh ij", 3, letters)).toEqual(["abc", "def", "gh", "ij"]);
});
