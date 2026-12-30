export type Turn = {
  rotate: 0 | 90 | 180 | 270;
  flip: boolean;
  flop: boolean;
};

/**
 * Turns the picture as it is seen. The server mirrors after turning, so while exactly one mirror
 * is on, a turn to the right is stored as one to the left.
 */
export function turned({ rotate, flip, flop }: Turn, way: "left" | "right") {
  const mirrored = flip !== flop;
  const step = (way === "right") !== mirrored ? 90 : 270;
  return ((rotate + step) % 360) as Turn["rotate"];
}

export const isSideways = (rotate: number) => rotate % 180 !== 0;

export const turnCss = ({ rotate, flip, flop }: Turn) =>
  `scale(${flop ? -1 : 1}, ${flip ? -1 : 1}) rotate(${rotate}deg)`;
