import { hasInside, type Shape } from "$/lib/draw";

export const canType = (s: Shape) => s.kind === "text" || hasInside(s.kind);
