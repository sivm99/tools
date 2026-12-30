import { linePath, type Point, smoothPath } from "./curve";
import { loopingNoise } from "./random";
import { type Draw, ramp } from "./scene";

/** Rolling hills, the back ones first. */
export const drawWaves: Draw = (settings, { width, height }, phase) => {
  const { complexity, contrast, layers, seed } = settings;
  const steps = complexity + 1;
  const marks = Array.from({ length: layers }, (_, i) => {
    const noise = loopingNoise(seed + i * 17, phase);
    const base = height * (0.3 + (0.62 * (i + 0.5)) / layers);
    const tall = (height * 0.34 * contrast) / 100;
    const crest = Array.from({ length: steps + 1 }, (__, k): Point => [
      (k / steps) * width,
      base + noise(k * 0.61 + 0.31, i * 0.4 + 0.5) * tall,
    ]);
    return {
      d: linePath(smoothPath(crest, false), [width, height], [0, height]),
      color: ramp(settings, i, layers),
    };
  });
  return { marks };
};
