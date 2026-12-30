import { expect, test } from "bun:test";

import { plainStyle } from "../draw/style";
import { contrastOf, judge, printWidth } from "./verdict";

const at = (style: object) => ({
  style: { ...plainStyle, ...style },
  text: "x",
});

test("contrast is that of the weakest colour", () => {
  expect(contrastOf(at({ fg: "#000000" }).style).ratio).toBeCloseTo(21);
  const weak = { fg: "#000000", fill: "linear", fg2: "#cccccc" };
  expect(contrastOf(at(weak).style).ratio).toBeLessThan(2);
});

test("verdicts", () => {
  expect(judge(at({}), true).level).toBe("good");
  expect(judge(at({ fg: "#ffffff", bg: "#000000" }), true).level).toBe("risky");
  expect(judge(at({ fg: "#eeeeee" }), true).level).toBe("bad");
  expect(judge(at({ quiet: 0 }), true).advice).toHaveLength(1);
  expect(judge(at({}), false).level).toBe("bad");
});

test("print size grows with distance and density", () => {
  expect(printWidth({ size: 25, width: 33 }, 100)).toBe(132);
  expect(printWidth({ size: 66, width: 66 }, 100)).toBe(200);
});
