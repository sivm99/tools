import { expect, test } from "bun:test";

import { emptyDrawing, newShape, newTree, zDrawing } from "$/lib/draw";

import { drawingSvg } from "./svg";

let n = 0;
const id = () => `x${++n}`;
const tools = {
  paint: () => "#123456",
  measure: (text: string, size: number) => text.length * size * 0.5,
  fonts: {},
  background: true,
};

test("an empty page gives nothing to save", () => {
  expect(drawingSvg(emptyDrawing(), tools)).toBeNull();
});

test("everything on the page is in the file, and words can't break out of it", () => {
  const drawing = zDrawing.parse({
    ...emptyDrawing("A & B"),
    blocks: newTree(id).map((b) => ({ ...b, label: "<b>Tom</b>" })),
    shapes: [
      newShape("s", "box", -50, 300, { w: 200, h: 100, text: "In a box" }),
      newShape("t", "text", 0, 500, { w: 80, h: 28, text: 'Say "hi"' }),
    ],
  });
  const { svg, width, height } = drawingSvg(drawing, tools)!;
  expect(svg).toContain("<title>A &amp; B</title>");
  expect(svg).not.toContain("<b>");
  expect(svg).toContain("&lt;b&gt;Tom&lt;/b&gt;");
  expect(svg).toContain("Say &quot;hi&quot;");
  expect(svg.match(/rx="14"/g)).toHaveLength(3);
  // two lines between three blocks, and the box
  expect(svg.match(/<path /g)).toHaveLength(3);
  expect(svg).not.toContain("var(");
  expect([width, height]).toEqual([508, 608]);
});

test("words keep their font and stand where they stand on the page", () => {
  const drawing = zDrawing.parse({
    ...emptyDrawing(),
    shapes: [
      newShape("a", "box", 0, 0, {
        w: 200,
        h: 100,
        text: "Hi",
        font: "hand",
        align: "right",
      }),
      newShape("b", "text", 0, 200, { w: 80, h: 28, text: "Usual" }),
    ],
  });
  const { svg } = drawingSvg(drawing, {
    ...tools,
    fonts: { hand: "data:font/woff2;base64,AA" },
  })!;
  expect(svg).toMatch(
    /<text x="184" [^>]*font-family="'Shantell Sans', cursive" text-anchor="end"/,
  );
  expect(svg).toContain('@font-face{font-family:"Shantell Sans"');
  expect(svg.match(/font-family="'/g)).toHaveLength(1);
});

test("a drawing from before there were fonts still opens", () => {
  const { font: _, align: __, ...old } = newShape("a", "text", 0, 0);
  const [shape] = zDrawing.parse({ ...emptyDrawing(), shapes: [old] }).shapes;
  expect(shape).toMatchObject({ font: "sans", align: null });
});
