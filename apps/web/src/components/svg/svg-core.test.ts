import { describe, expect, test } from "bun:test";

import { cleanCss, cleanSvg } from "./clean";
import { mix, parseColor, shiftHue, tint } from "./color";
import { tokenize } from "./highlight";
import { countShapes, outlineSvg } from "./outline";
import { capSize, placeInside, targetSizes } from "./raster-size";
import { findColors, readSwaps, recolor, writeSwaps } from "./recolor";
import { resize, sizeOf } from "./svg-size";
import { parseSvg, writeSvg } from "./xml";

const svg = (inside: string, attrs = 'viewBox="0 0 24 24"') =>
  parseSvg(`<svg ${attrs}>${inside}</svg>`);

describe("reading", () => {
  test("comments, CDATA, entities and the missing namespace", () => {
    const root = parseSvg(
      `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY c "#f00">]><!-- hi --><svg><style><![CDATA[a>b{}]]></style><path fill='&c;' d="M0 0"/>&#65;&amp;</svg>`,
    );
    expect(writeSvg(root)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg"><style>a&gt;b{}</style><path fill="#f00" d="M0 0"/>A&amp;</svg>',
    );
  });
  test("prefixed files become plain ones", () => {
    const root = parseSvg(
      '<svg:svg xmlns:svg="http://www.w3.org/2000/svg"><svg:g/></svg:svg>',
    );
    expect(writeSvg(root)).toContain("<g/></svg>");
  });
  test("says where a mistake is", () => {
    expect(() => parseSvg("<svg>\n<g>\n</svg>")).toThrow("line 3");
    expect(() => parseSvg("<svg><path d=></svg>")).toThrow("line 1");
    expect(() => parseSvg("hello")).toThrow("no SVG");
    expect(() => parseSvg(`<svg>${"<g>".repeat(5000)}`)).toThrow("deeply");
  });
});

describe("size", () => {
  test("falls back to the viewBox", () => {
    expect(sizeOf(svg(""))).toEqual({ width: 24, height: 24 });
    expect(sizeOf(svg("", 'width="100" viewBox="0 0 20 10"'))).toEqual({
      width: 100,
      height: 50,
    });
    expect(sizeOf(svg("", 'width="100%" viewBox="0 0 20 10"'))).toEqual({
      width: 20,
      height: 10,
    });
    expect(sizeOf(svg("", ""))).toEqual({ width: 300, height: 150 });
  });
  test("resizing without a viewBox adds one", () => {
    const { attrs } = resize(svg("", 'width="10" height="20"'), {
      width: 100,
      height: 200,
    });
    expect(attrs).toMatchObject({ viewBox: "0 0 10 20", width: "100" });
  });
});

describe("cleaning", () => {
  const cleaned = (inside: string, attrs?: string) =>
    writeSvg(cleanSvg(svg(inside, attrs)));
  test("nothing that runs or loads is left", () => {
    const out = cleaned(
      `<script>alert(1)</script><x:script xmlns:x="http://www.w3.org/2000/svg">alert(1)</x:script>
      <foreignObject><iframe src="https://evil.test"/></foreignObject><SCRIPT/>
      <image href="https://evil.test/a.png" onerror="alert(1)"/><use xlink:href="https://evil.test#a"/>
      <a href=" javascript:alert(1)"><path d="M0 0"/></a><set attributeName="onload" to="alert(1)"/>
      <animate attributeName="xlink:href" values="javascript:alert(1)"/>
      <g style="fill:url(https://evil.test/#a);stroke:red" filter="url('//evil.test#f')" v-html="x"/>
      <style>@import "https://evil.test/a.css"; .a{background:u\\72 l(https://evil.test/b)} .b{fill:url(#ok)} .c{background:image-set("https://evil.test/c" 1x)}</style>`,
      'onload="alert(1)" xml:base="https://evil.test"',
    );
    expect(out).not.toMatch(
      /evil|alert|script|onload|onerror|foreignObject|v-html/i,
    );
    expect(out).toContain("url(#ok)");
    expect(out).toContain("stroke:red");
  });
  test("keeps what is inside the file", () => {
    const image = '<image href="data:image/png;base64,AAAA"/>';
    expect(cleaned(image)).toContain(image);
    expect(cleaned('<use xlink:href="#a"/>')).toContain('xlink:href="#a"');
    expect(cleanCss('@imp@import "a";ort "https://evil.test";')).not.toContain(
      "@import",
    );
    expect(cleanCss("fill:url('#a')")).toBe("fill:url('#a')");
    expect(cleaned('<image href="data:image/svg+xml,x"/>')).not.toContain(
      "data:",
    );
  });
});

describe("colours", () => {
  test("every way to write one", () => {
    for (const text of [
      "#F00",
      "red",
      "rgb(255,0,0)",
      "rgb(100% 0% 0%)",
      "hsl(0 100% 50%)",
      "#ff0000ff",
    ])
      expect(parseColor(text)).toEqual({ hex: "ff0000", alpha: "" });
    expect(parseColor("rgba(255, 0, 0, .5)")).toEqual({
      hex: "ff0000",
      alpha: "80",
    });
    expect(parseColor("none")).toBeNull();
  });
  test("shifting, tinting and mixing", () => {
    expect(shiftHue("3366cc", 360)).toBe("3366cc");
    expect(shiftHue("808080", 90)).toBe("808080");
    expect(tint("000000", "ff0000")).toBe("000000");
    expect(tint("ffffff", "ff0000")).toBe("ffffff");
    expect([mix("112233", "ff8800", 0), mix("112233", "ff8800", 1)]).toEqual([
      "112233",
      "ff8800",
    ]);
  });
  const art = svg(
    `<style>.a{fill:#f00;stroke:blue}</style><path class="a" style="fill: red; color:#0f08"/><path/><circle stroke="currentColor"/><stop stop-color="RED"/><path fill="url(#red) #00f"/>`,
  );
  test("are found everywhere and counted", () => {
    expect(
      Object.fromEntries(findColors(art).map((s) => [s.key, s.uses])),
    ).toEqual({
      ff0000: 3,
      "0000ff": 2,
      "00ff00": 1,
      "000000": 2,
      current: 1,
    });
  });
  test("are swapped, keeping transparency and links", () => {
    const swaps = "ff0000-111111.00ff00-222222.000000-333333.current-444444";
    const out = writeSvg(
      recolor(art, { swaps, hue: 0, mono: false, tone: "#000000" }),
    );
    expect(out).toContain(".a{fill:#111111;stroke:blue}");
    expect(out).toContain("color:#22222288");
    expect(out).toContain('fill="#333333"');
    expect(out).toContain('stroke="#444444"');
    expect(out).toContain('fill="url(#red) #00f"');
  });
  test("the address keeps only real swaps", () => {
    const swaps = readSwaps(
      "ff0000-00ff00.bad.current-0000ff.112233-112233.<x>-000000",
    );
    expect(writeSwaps(swaps)).toBe("ff0000-00ff00.current-0000ff");
  });
});

test("outline drops the paint and keeps the shapes", () => {
  const art = svg(
    '<style>path{fill:red}</style><g opacity=".5"><path fill="red" style="stroke:red" d="M0 0"/></g><rect/>',
  );
  expect(countShapes(art)).toBe(2);
  const out = writeSvg(outlineSvg(art, "#abcdef"));
  expect(out).not.toContain("red");
  expect(out).toContain('fill="none" stroke="#abcdef"');
});

describe("picture sizes", () => {
  const own = { width: 24, height: 12 };
  const base = { by: "scale" as const, scales: [3, 1], width: 0, height: 0 };
  test("scales, exact sides and the cap", () => {
    expect(targetSizes(own, base).map((s) => s.width)).toEqual([24, 72]);
    expect(targetSizes(own, { ...base, by: "exact", width: 100 })[0]).toEqual({
      width: 100,
      height: 50,
      capped: false,
    });
    const big = capSize({ width: 100_000, height: 50_000 });
    expect(big.capped).toBe(true);
    expect(big.width * big.height).toBeLessThanOrEqual(16_777_216);
  });
  test("the drawing sits whole and centred", () => {
    expect(placeInside(own, { width: 100, height: 100 }, 10)).toEqual({
      x: 10,
      y: 30,
      width: 80,
      height: 40,
    });
  });
});

test("tokens cover the right text", () => {
  const code = '<path fill="red" />';
  const found = tokenize(code).map((t) => [t.kind, code.slice(t.start, t.end)]);
  expect(found).toEqual([
    ["tag", "<path"],
    ["name", "fill"],
    ["text", '"red"'],
    ["tag", "/>"],
  ]);
});
