type Encoded = {
  bytes: Uint8Array<ArrayBuffer>;
  quality: number;
  width: number;
  height: number;
};

const LOWEST_QUALITY = 30;
const SHRINKS = 6;

/** The highest quality that fits `target` bytes; when even a low one doesn't, a smaller picture. */
export async function fitToTarget(
  encode: (quality: number, scale: number) => Promise<Encoded>,
  {
    target,
    quality,
    adjustable,
  }: { target: number; quality: number; adjustable: boolean },
) {
  let scale = 1;
  let smallest: Encoded | null = null;
  for (let shrink = 0; shrink <= SHRINKS; shrink++) {
    const full = await encode(quality, scale);
    if (full.bytes.length <= target) return full;
    smallest = full;
    if (adjustable) {
      const lowest = await encode(Math.min(LOWEST_QUALITY, quality), scale);
      if (lowest.bytes.length <= target)
        return search(encode, lowest, quality - 1, target, scale);
      smallest = lowest;
    }
    scale *= Math.min(0.9, Math.sqrt(target / smallest.bytes.length));
  }
  return smallest!;
}

async function search(
  encode: (quality: number, scale: number) => Promise<Encoded>,
  fits: Encoded,
  highest: number,
  target: number,
  scale: number,
) {
  let best = fits;
  let low = fits.quality + 1;
  let high = highest;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const tried = await encode(middle, scale);
    if (tried.bytes.length <= target) {
      best = tried;
      low = middle + 1;
    } else high = middle - 1;
  }
  return best;
}
