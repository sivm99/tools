import { create } from "zustand";

/** The running camera, if there is one. It is only asked for after a tap. */
export const useCamera = create<{
  stream: MediaStream | null;
  show: (stream: MediaStream) => void;
  hide: () => void;
}>()((set) => ({
  stream: null,
  show: (stream) => set({ stream }),
  hide: () => set({ stream: null }),
}));
