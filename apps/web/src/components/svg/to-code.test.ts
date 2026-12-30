import { describe, expect, test } from "bun:test";

import { componentName, toCode, toDataUri } from "./to-code";
import { parseSvg } from "./xml";

const options = {
  as: "react",
  name: "arrow-right",
  current: false,
  safe: true,
  fluid: false,
} as const;
const art = parseSvg(
  `<svg width="24" height="24" viewBox="0 0 24 24" onload="x()"><g class="a" stroke-width="2" style="--k: 1; fill-opacity: .5" data-id="q" xlink:href="#b"><path fill="#f00" d="M0 0"/></g><text>a {b} "c"</text></svg>`,
);

describe("React", () => {
  const code = toCode(art, options);
  test("is a typed component with its props spread", () => {
    expect(code).toContain(
      "export const ArrowRight = (props: SVGProps<SVGSVGElement>) => (",
    );
    expect(code).toContain('viewBox="0 0 24 24" {...props}>');
    expect(code).not.toContain("onload");
  });
  test("has React's attribute names", () => {
    expect(code).toContain('className="a" strokeWidth="2"');
    expect(code).toContain(
      'style={{ "--k": "1", fillOpacity: ".5" } as CSSProperties}',
    );
    expect(code).toContain('data-id="q" href="#b"');
  });
  test("compiles, whatever the text holds", () => {
    expect(() =>
      new Bun.Transpiler({ loader: "tsx" }).transformSync(code),
    ).not.toThrow();
    expect(code).toContain('{"a {b} \\"c\\""}');
  });
  test("follows the text colour and lets go of its size", () => {
    const icon = toCode(art, { ...options, current: true, fluid: true });
    expect(icon).toContain('fill="currentColor"');
    expect(icon).not.toContain('width="24"');
  });
});

test("names are always valid", () => {
  expect(["my icon", "2fast", "", "già"].map(componentName)).toEqual([
    "MyIcon",
    "Icon2fast",
    "Icon",
    "Gi",
  ]);
});

test("Vue leaves curly brackets alone", () => {
  const hostile = parseSvg("<svg><text>{{ x }}</text></svg>");
  expect(toCode(hostile, { ...options, as: "vue" })).toContain("v-pre");
});

describe("CSS and data URI", () => {
  test("the address decodes to the same drawing", () => {
    const uri = toDataUri(
      parseSvg(
        `<svg><path fill="#f00"/> <text font-family="'A'">é "x" 5%</text></svg>`,
      ),
    );
    expect(uri).not.toMatch(/["#<>\n]/);
    const back = parseSvg(decodeURIComponent(uri.slice(uri.indexOf(",") + 1)));
    expect(back.children[0]).toMatchObject({ attrs: { fill: "#f00" } });
    expect(JSON.stringify(back)).toContain("é");
  });
  test("background and mask", () => {
    expect(toCode(art, { ...options, as: "css" })).toMatch(
      /^\.arrow-right \{\n {2}width: 24px;/,
    );
    expect(toCode(art, { ...options, as: "mask" })).toContain(
      "background: currentColor;",
    );
  });
});
