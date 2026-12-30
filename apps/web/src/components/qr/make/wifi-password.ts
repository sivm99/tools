import { create } from "zustand";

/** Only ever in memory: a bookmark or a shared link must not carry it. */
export const useWifiPassword = create<{
  password: string;
  set: (password: string) => void;
}>()((set) => ({ password: "", set: (password) => set({ password }) }));
