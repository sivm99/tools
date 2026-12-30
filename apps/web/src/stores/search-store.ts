import { create } from "zustand";

export type Overlay = "command-menu" | "tool-map" | "shortcuts";

type SearchState = {
  /** The overlay on screen. Follows the dialogs, which open and close by themselves. */
  open: Overlay | null;
  /** Typed into the search or the map. */
  text: string;
  /** The highlighted row, by its place in the list. */
  at: number;
  follow: (id: Overlay, isOpen: boolean) => void;
  type: (text: string) => void;
  point: (at: number) => void;
};

const fresh = { text: "", at: 0 };

export const useSearch = create<SearchState>()((set) => ({
  open: null,
  ...fresh,
  follow: (id, isOpen) =>
    set((s) => {
      if (isOpen) return { open: id, ...fresh };
      return s.open === id ? { open: null, ...fresh } : s;
    }),
  type: (text) => set({ ...fresh, text }),
  point: (at) => set({ at }),
}));

const dialog = (id: string) =>
  document.getElementById(id) as HTMLDialogElement | null;

export const closeOverlay = () =>
  dialog(useSearch.getState().open ?? "")?.close();

export function showOverlay(id: Overlay) {
  const next = dialog(id);
  if (!next || next.open) return;
  closeOverlay();
  next.showModal();
}

export function toggleOverlay(id: Overlay) {
  if (dialog(id)?.open) dialog(id)?.close();
  else showOverlay(id);
}
