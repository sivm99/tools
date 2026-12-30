import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "system" | "light" | "dark";
const light = () => window.matchMedia("(prefers-color-scheme: light)");

export const useTheme = create<{
  theme: Theme;
  setTheme: (theme: Theme) => void;
}>()(
  persist((set) => ({ theme: "system", setTheme: (theme) => set({ theme }) }), {
    name: "tools-theme",
  }),
);

function apply() {
  const { theme } = useTheme.getState();
  const mode =
    theme === "system" ? (light().matches ? "light" : "dark") : theme;
  document.documentElement.dataset.theme = mode;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", mode === "light" ? "#f0f2ec" : "#07090d");
}

/** Keep in step with the script in index.html. */
export function startTheme() {
  apply();
  useTheme.subscribe(apply);
  light().addEventListener("change", apply);
}
