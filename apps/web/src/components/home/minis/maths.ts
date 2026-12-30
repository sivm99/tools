export const clamp = (x: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Slow, fast, slow. */
export const ease = (x: number) => {
  const k = clamp(x);
  return k * k * k * (k * (6 * k - 15) + 10);
};

/** 0 before `from`, 1 after `to`, eased between. */
export const between = (t: number, from: number, to: number) =>
  ease((t - from) / (to - from));

/** The same "random" number from 0 to 1 for the same n, every time. */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
