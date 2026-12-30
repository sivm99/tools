import type { AnyRouter } from "@tanstack/react-router";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { findTool } from "@/lib/catalog";
import { addUse, type Use } from "@/lib/search/uses";

/** What was opened, for "Recent" and "Most used" in the search. Only ids, and only on this device. */
export const useUsed = create<{ used: Use[]; open: (id: string) => void }>()(
  persist(
    (set) => ({
      used: [],
      open: (id) => set((s) => ({ used: addUse(s.used, id, Date.now()) })),
    }),
    { name: "tools-used" },
  ),
);

/** Every tool that opens counts, however someone got there. */
export const countTools = (router: AnyRouter) =>
  router.subscribe("onResolved", ({ pathChanged, toLocation }) => {
    const tool = findTool(toLocation.pathname);
    if (tool && pathChanged) useUsed.getState().open(`tool:${tool.path}`);
  });
