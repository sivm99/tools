import { create } from "zustand";

export type Ring = { color: string; name: string };
/** What others have selected, or are about to drop something on. */
export const useRings = create<Record<string, Ring>>()(() => ({}));

/** White text is readable on every one of these. */
const COLORS = [
  "#7c3aed",
  "#c2410c",
  "#0369a1",
  "#be185d",
  "#15803d",
  "#4338ca",
  "#a16207",
  "#b91c1c",
  "#0f766e",
  "#86198f",
];
export const personColor = (n: number) => COLORS[n % COLORS.length]!;

export const NameTag = ({ ring }: { ring: Ring }) => (
  <span
    className="absolute -top-7 left-0 rounded-md px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-white"
    style={{ background: ring.color }}
  >
    {ring.name}
  </span>
);
