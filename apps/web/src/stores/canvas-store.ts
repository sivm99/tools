import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Pattern = "dots" | "grid" | "lines" | "plain";
export const PAGE_COLORS = [
  "usual",
  "plain",
  "warm",
  "green",
  "blue",
  "rose",
] as const;
export type PageColor = (typeof PAGE_COLORS)[number];

type Canvas = {
  /** Of the Draw page; the rest of the site keeps its dots. */
  pattern: Pattern;
  color: PageColor;
  /** The dots light up around the pointer, on every page. */
  glow: boolean;
};

/** How this browser likes its canvas. It is not part of a drawing, so guests keep their own. */
export const useCanvas = create<Canvas>()(
  persist((): Canvas => ({ pattern: "dots", color: "usual", glow: true }), {
    name: "tools-canvas",
  }),
);

export const toggleGlow = () => useCanvas.setState((s) => ({ glow: !s.glow }));
