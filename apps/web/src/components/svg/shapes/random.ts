/** Repeatable randomness (mulberry32): the same seed always gives the same numbers. */
export function randomFrom(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export type Field = (x: number, y: number) => number;

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth hills and valleys, about -1 to 1 (Perlin's gradient noise). */
export function noiseFrom(seed: number): Field {
  const random = randomFrom(seed);
  const slopes = Array.from({ length: 256 }, () => {
    const angle = random() * Math.PI * 2;
    return [Math.cos(angle), Math.sin(angle)] as const;
  });
  const slope = (x: number, y: number) =>
    slopes[
      (Math.imul(x, 73) + Math.imul(y, 151) + Math.imul(x * y, 31)) & 255
    ]!;
  return (x, y) => {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const dx = x - left;
    const dy = y - top;
    const corner = (cx: number, cy: number) => {
      const [gx, gy] = slope(left + cx, top + cy);
      return gx * (dx - cx) + gy * (dy - cy);
    };
    const u = fade(dx);
    return (
      1.5 *
      lerp(
        lerp(corner(0, 0), corner(1, 0), u),
        lerp(corner(0, 1), corner(1, 1), u),
        fade(dy),
      )
    );
  };
}

/** Two noises turning into each other and back as `phase` goes from 0 to 1. At 0 it is the first one. */
export function loopingNoise(seed: number, phase: number): Field {
  const first = noiseFrom(seed);
  if (!phase) return first;
  const second = noiseFrom(seed + 7919);
  const a = Math.cos(phase * Math.PI * 2);
  const b = Math.sin(phase * Math.PI * 2);
  return (x, y) => a * first(x, y) + b * second(x + 31.4, y + 15.9);
}
