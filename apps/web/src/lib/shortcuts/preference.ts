import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Shortcuts of a single key can get in the way of speech input, so they can be turned off. */
export const useSingleKeys = create<{
  on: boolean;
  turn: (on: boolean) => void;
}>()(
  persist((set) => ({ on: true, turn: (on) => set({ on }) }), {
    name: "tools-single-keys",
  }),
);
