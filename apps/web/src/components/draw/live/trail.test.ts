import { expect, test } from "bun:test";

import type { Sample } from "$/lib/draw";

import { Trail } from "./trail";

const line = (from: number, to: number): Sample[] =>
  Array.from({ length: (to - from) / 10 }, (_, i) => {
    const t = from + i * 10;
    return [t, ["", t, 0]];
  });
/** Plays 20 to 60 frames and gives the steps between them */
const play = (trail: Trail, messages: [arrives: number, Sample[]][]) => {
  const steps: number[] = [];
  let was: number | null = null;
  for (let now = 5000; now < 6000; now += 16) {
    for (const [arrives, samples] of messages.splice(
      0,
      messages.findLastIndex((m) => m[0] <= now) + 1,
    ))
      trail.add(samples, arrives);
    const { at } = trail.at(trail.time(now));
    if (at && was !== null) steps.push(at[1] - was);
    was = at?.[1] ?? null;
  }
  return steps;
};

test("a hand that moves evenly is seen moving evenly, though messages come in bursts", () => {
  // sent every 30 ms, on a clock 4000 behind; each takes 20 to 45 ms
  const messages = Array.from({ length: 30 }, (_, i): [number, Sample[]] => [
    5000 + i * 30 + 20 + ((i * 7) % 26),
    line(970 + i * 30, 1000 + i * 30),
  ]);
  const steps = play(new Trail(), messages).slice(12, 45);
  expect(steps.length).toBe(33);
  // 16 ms is 16 units; without playing back it would stand still and jump by 30
  for (const step of steps) expect(Math.abs(step - 16)).toBeLessThan(9);
});

test("what arrives twice or too late changes nothing, and a gap is filled by the next message", () => {
  const trail = new Trail();
  trail.add(line(0, 60), 100);
  // the message with 60 to 90 got lost; the next one repeats it
  trail.add(line(30, 120), 160);
  trail.add(line(60, 90), 170);
  expect(trail.between(0, 200).map((at) => at[1])).toEqual(
    line(0, 120).map(([t]) => t),
  );
  expect(trail.at(65).at).toEqual(["", 65, 0]);
});

test("a line that is being drawn stays whole, and older movement is forgotten", () => {
  const trail = new Trail();
  trail.add(line(0, 5000), 5000);
  trail.forget(9000, 1000);
  expect(trail.between(0, 5000)).toHaveLength(400);
  trail.forget(9000);
  expect(trail.at(9000).at).toEqual(["", 4990, 0]);
  expect(trail.between(0, 5000)).toHaveLength(1);
});

test("a pointer that left is gone, and starts again where it comes back", () => {
  const trail = new Trail();
  trail.add([[0, ["", 1, 1]], [10, null], [500, ["", 90, 90]]], 500); // prettier-ignore
  expect(trail.at(5).at).toEqual(["", 1, 1]);
  expect(trail.at(200).at).toBeNull();
  expect(trail.at(500).at).toEqual(["", 90, 90]);
});
