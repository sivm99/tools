import { create } from "zustand";

/** Whether the guide is open, and the entry it should show first. */
export const helpStore = create<{ open: boolean; at: string | null }>(() => ({
  open: false,
  at: null,
}));
