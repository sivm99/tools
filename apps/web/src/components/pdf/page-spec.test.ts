import { expect, test } from "bun:test";

import {
  move,
  parseOrder,
  removeAt,
  turnAt,
  writeOrder,
} from "./organize-model";
import { formatPages, parseParts, pickedPages } from "./page-spec";
import { cutAt, leaveOut } from "./split-model";

test("reads page lists like the engine does", () => {
  expect(parseParts("1-3, 5,8-", 9).parts).toEqual([[0, 1, 2], [4], [7, 8]]);
  expect(parseParts("3-1,-2", 3).parts).toEqual([
    [2, 1, 0],
    [0, 1],
  ]);
  expect(pickedPages("", 4).size).toBe(0);
  for (const bad of ["7", "0", "-", "1-2-3", "1 2"])
    expect(parseParts(bad, 4).error).not.toBeNull();
});

test("writes page lists", () => {
  expect(formatPages([4, 0, 1, 2])).toBe("1-3, 5");
  expect(formatPages([])).toBe("");
});

test("cuts, joins and leaves out pages", () => {
  expect(cutAt("", 2, 6)).toBe("1-3, 4-6");
  expect(cutAt("1-3, 4-6", 2, 6)).toBe("");
  expect(cutAt("1-3, 4-6", 4, 6)).toBe("1-3, 4-5, 6");
  expect(leaveOut("", 2, 6)).toBe("1-2, 4-6");
  expect(leaveOut("1-2, 4-6", 2, 6)).toBe("1-2, 3, 4-6");
});

test("keeps the page order as short text", () => {
  expect(writeOrder(parseOrder("", 3), 3)).toBe("");
  const turned = turnAt(parseOrder("", 3), new Set([1]), 90);
  expect(writeOrder(turned, 3)).toBe("1,2r90,3");
  expect(writeOrder(turnAt(turned, new Set([1]), -90), 3)).toBe("");
  expect(writeOrder(parseOrder("3,b,1,9", 3), 3)).toBe("3,b,1");
  expect(writeOrder(removeAt(parseOrder("", 3), new Set([0])), 3)).toBe("2,3");
  expect(move(["a", "b", "c", "d"], ["a", "c"], 2)).toEqual([
    "b",
    "d",
    "a",
    "c",
  ]);
});
