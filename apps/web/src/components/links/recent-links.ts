import type { ShortLink } from "$/lib/tools/links";
import { create } from "zustand";
import { persist } from "zustand/middleware";

const KEEP = 20;

/** Short links made in this browser. They are kept nowhere else. */
export const useRecentLinks = create<{
  links: ShortLink[];
  add: (link: ShortLink) => void;
  clear: () => void;
}>()(
  persist(
    (set) => ({
      links: [],
      add: (link) =>
        set((s) => ({
          links: [
            link,
            ...s.links.filter((old) => old.shortUrl !== link.shortUrl),
          ].slice(0, KEEP),
        })),
      clear: () => set({ links: [] }),
    }),
    { name: "tools-recent-links" },
  ),
);
