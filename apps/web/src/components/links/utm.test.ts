import { expect, test } from "bun:test";

import { tagLink, zUtm } from "./utm";

const make = (values: object) => tagLink(zUtm.parse(values))?.url;

test("adds only the tags that are filled in", () =>
  expect(
    make({ url: "a.in", source: "Whats App", campaign: "Diwali 50% & more" }),
  ).toBe(
    "https://a.in/?utm_source=whats_app&utm_campaign=diwali_50%25_%26_more",
  ));
test("keeps what was there, in place, and the hash at the end", () =>
  expect(
    make({ url: "https://a.in/x?q=a+b&utm_source=old#top", source: "new" }),
  ).toBe("https://a.in/x?q=a+b&utm_source=new#top"));
test("can leave the words as typed", () =>
  expect(make({ url: "a.in/x", source: "My List", tidy: false })).toBe(
    "https://a.in/x?utm_source=My%20List",
  ));
test("no address, no link", () => {
  expect(make({ source: "x" })).toBeUndefined();
  expect(make({ url: "a.in" })).toBe("https://a.in");
});
