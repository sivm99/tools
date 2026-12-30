import { create } from "zustand";

/** Upload progress from 0 to 1 by API path; missing when nothing is being sent. */
export const useProgress = create<{
  sent: Record<string, number>;
  set: (path: string, value: number) => void;
  clear: (path: string) => void;
}>()((set) => ({
  sent: {},
  set: (path, value) => set((s) => ({ sent: { ...s.sent, [path]: value } })),
  clear: (path) =>
    set((s) => {
      const { [path]: _done, ...sent } = s.sent;
      return { sent };
    }),
}));
