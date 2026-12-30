import { describe, expect, test } from "bun:test";

import { findEntries, PLACES, startLists } from "./find";
import { nearWords, rank } from "./rank";
import { addUse, type Use, USES_KEPT, worth } from "./uses";

const DAY = 24 * 3600_000;
const titles = (text: string) =>
  findEntries(PLACES, text).map(({ title }) => title);

describe("search", () => {
  test.each([
    ["merge", "Merge PDF"],
    ["join", "Merge PDF"],
    ["join two pdfs", "Merge PDF"],
    ["remove password", "Unlock PDF"],
    ["jpg to pdf", "JPG to PDF"],
    ["PDF to JPG", "PDF to JPG"],
    ["compress photo to 200 KB", "Compress photo to 200 KB"],
    ["photo 150kb", "Compress photo to 150 KB"],
    ["QR for WiFi", "QR for Wi-Fi"],
    ["wifi qr", "QR for Wi-Fi"],
    ["UPI QR", "UPI QR"],
    ["passport size", "Passport size photo"],
    ["2 pages per sheet", "2 pages per sheet"],
    ["mirror", "Mirror a picture"],
    ["watermark", "Watermark PDF"],
    ["whiteboard", "Draw"],
    ["shorten url", "Shorten a link"],
    ["black and white photo", "Black and white photo"],
  ])("“%s” finds %s first", (text, title) => {
    expect(titles(text)[0]).toBe(title);
  });

  test.each([
    ["shrink", ["Compress PDF", "Compress image"]],
    ["WebP", ["Convert to WebP", "WebP to JPG"]],
    ["gpay", ["UPI QR", "QR code maker"]],
    ["password", ["Unlock PDF", "Protect PDF"]],
    ["compress pdf to 200 kb", ["Compress PDF"]],
  ])("“%s” has all of %p near the top", (text, wanted) => {
    expect(titles(text).slice(0, 4)).toEqual(expect.arrayContaining(wanted));
  });

  test.each([
    ["mrege", "Merge PDF"],
    ["comprss image", "Compress image"],
    ["watermrak", "Watermark PDF"],
    ["pasport size", "Passport size photo"],
    ["reszie image", "Resize image"],
    ["comp", "Compress PDF"],
    ["base64", "Image to Base64"],
  ])("forgives “%s”", (text, title) => {
    expect(titles(text).slice(0, 3)).toContain(title);
  });

  test("a number has to be the number", () => {
    expect(titles("9 pages per sheet")[0]).toBe("9 pages per sheet");
    expect(titles("pdf 200 kb").some((t) => t.includes("photo"))).toBe(false);
  });

  test("suggests words that exist when nothing fits", () => {
    expect(titles("zzzzqq")).toEqual([]);
    expect(nearWords(PLACES, "zzzzqq")).toEqual(["merge", "resize", "UPI"]);
    for (const word of nearWords(PLACES, "wotarmork"))
      expect(titles(word).length).toBeGreaterThan(0);
    expect(nearWords(PLACES, "wotarmork")).toContain("watermark");
  });

  test("of close matches, the one opened often wins; the rest stays out", () => {
    const list = [
      { id: "a", title: "Team notes" },
      { id: "b", title: "Team invites" },
      { id: "c", title: "Wallet" },
    ];
    const lift = (e: { id: string }) => (e.id === "b" ? 1 : 0);
    expect(rank(list, "team", 5).map((e) => e.id)).toEqual(["a", "b"]);
    expect(rank(list, "team", 5, lift).map((e) => e.id)).toEqual(["b", "a"]);
  });
});

describe("used", () => {
  test("newest first, each once, counted, and fading", () => {
    const uses = ["a", "b", "a"].reduce<Use[]>((u, id) => addUse(u, id, 0), []);
    expect(uses).toEqual([
      { id: "a", n: 2, at: 0 },
      { id: "b", n: 1, at: 0 },
    ]);
    expect(worth({ id: "a", n: 4, at: 0 }, 7 * DAY)).toBe(2);
  });

  test("a full list drops the least used, not the newest", () => {
    let uses: Use[] = [{ id: "home", n: 9, at: 0 }];
    for (let i = 0; i < USES_KEPT + 5; i++) uses = addUse(uses, `p${i}`, i);
    expect(uses).toHaveLength(USES_KEPT);
    expect(uses[0]?.id).toBe(`p${USES_KEPT + 4}`);
    expect(uses.some((u) => u.id === "home")).toBe(true);
  });

  test("recent and most used never repeat, nor show the page on screen", () => {
    const entries = "abcdefgh".split("").map((id) => ({ id: `tool:/${id}` }));
    const uses = "abcdefg"
      .split("")
      .map((id, i) => ({ id: `tool:/${id}`, n: i, at: 0 }));
    const { recent, most, rest } = startLists(entries, uses, "/a", 0);
    expect(recent.map((e) => e.id.at(-1)).join("")).toBe("bcdef");
    expect(most.map((e) => e.id.at(-1)).join("")).toBe("g");
    expect(rest.map((e) => e.id.at(-1)).join("")).toBe("h");
  });
});
