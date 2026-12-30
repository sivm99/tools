import { expect, test } from "bun:test";

import { cleanLink } from "./clean-link";

const CASES: [name: string, from: string, to: string][] = [
  [
    "campaign tags",
    "https://a.in/x?utm_source=wa&id=7&UTM_medium=y",
    "https://a.in/x?id=7",
  ],
  [
    "click ids",
    "https://a.in/?fbclid=1&gclid=2&igshid=3&mc_eid=4",
    "https://a.in",
  ],
  [
    "what is needed stays as written",
    "https://a.in/s?q=a+b%20c&fbclid=1&x",
    "https://a.in/s?q=a+b%20c&x",
  ],
  [
    "YouTube",
    "https://youtu.be/dQw4w9WgXcQ?si=abc&t=42",
    "https://youtu.be/dQw4w9WgXcQ?t=42",
  ],
  [
    "YouTube watch",
    "https://www.youtube.com/watch?v=abc&pp=x&feature=share",
    "https://www.youtube.com/watch?v=abc",
  ],
  ["X", "https://x.com/a/status/1?s=20&t=zz", "https://x.com/a/status/1"],
  ["s and t elsewhere", "https://a.in/?s=20&t=zz", "https://a.in/?s=20&t=zz"],
  [
    "Amazon",
    "https://www.amazon.in/Some-Long-Name/dp/B0ABCDEFGH/ref=sr_1_1?crid=1&keywords=tea&qid=9&sr=8-1&tag=me-21&th=1",
    "https://www.amazon.in/dp/B0ABCDEFGH?th=1",
  ],
  [
    "GitHub branches",
    "https://github.com/a/b?ref=main",
    "https://github.com/a/b?ref=main",
  ],
  ["ref elsewhere", "https://a.in/?ref=home", "https://a.in"],
  [
    "a Google redirect",
    "https://www.google.com/url?sa=t&url=https%3A%2F%2Fa.in%2Fx%3Futm_source%3Dg%26id%3D1&ved=2",
    "https://a.in/x?id=1",
  ],
  [
    "a redirect in a redirect",
    `https://l.facebook.com/l.php?u=${encodeURIComponent("https://www.google.com/url?q=https://a.in/y")}&h=AT0`,
    "https://a.in/y",
  ],
  ["AMP", "https://www.google.com/amp/s/a.in/news/1", "https://a.in/news/1"],
  ["a link in a message", "Look (https://a.in/x?fbclid=1)!", "https://a.in/x"],
  ["no https", "a.in/x?fbclid=1", "https://a.in/x"],
  ["a campaign in the hash", "https://a.in/x#xtor=1", "https://a.in/x"],
];

for (const [name, from, to] of CASES)
  test(name, () => expect(cleanLink(from)?.url).toBe(to));

test("says what went and why", () => {
  const { parts, removed, unwrapped } = cleanLink(
    "https://out.reddit.com/x?url=https%3A%2F%2Fa.in%2Fp%3Ffbclid%3D1%26id%3D2",
  )!;
  expect(unwrapped).toEqual(["out.reddit.com"]);
  expect(removed).toBe(1);
  expect(parts.map((p) => p.text).join("")).toBe(
    "https://a.in/p?fbclid=1&id=2",
  );
  expect(parts.find((p) => p.label === "fbclid")).toMatchObject({
    tone: "removed",
    note: "Facebook click ID",
  });
});

test("never follows a redirect to something that isn't a web page", () =>
  expect(
    cleanLink("https://www.google.com/url?q=javascript:alert(1)")?.unwrapped,
  ).toEqual([]));

test("not a link", () => {
  expect(cleanLink("")).toBeNull();
  expect(cleanLink("hello there")).toBeNull();
});
