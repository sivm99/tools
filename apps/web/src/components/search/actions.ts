import {
  BookOpen,
  Keyboard,
  Link as LinkIcon,
  Map as MapIcon,
  SunMoon,
} from "lucide-react";
import { toast } from "sonner";

import { findTool, sectionOf } from "@/lib/catalog";
import { openHelp } from "@/lib/help";
import { isDesktop } from "@/lib/shortcuts/desktop";
import { switchTheme } from "@/lib/shortcuts/start";
import { showOverlay } from "@/stores/search-store";

import type { Entry } from "./result-row";

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied, with every setting in it");
  } catch {
    toast.error("Couldn't copy. Copy the address from the address bar instead");
  }
}

/** What the search can do on this page, besides opening another. */
export const actionsFor = (path: string): Entry[] => [
  ...(findTool(path) && sectionOf(path)?.id !== "draw"
    ? [
        {
          id: "do:copy",
          title: "Copy a link to this tool as set",
          about: "Every setting is in the link. Files and passwords are not.",
          words: "share url address bookmark settings",
          icon: LinkIcon,
          run: () => void copyLink(),
        },
      ]
    : []),
  {
    id: "do:map",
    title: "Map of all tools",
    about: "Every section and tool on one page.",
    words: "overview all list sitemap browse",
    icon: MapIcon,
    keys: "map",
    run: () => showOverlay("tool-map"),
  },
  {
    id: "do:theme",
    title: "Light or dark",
    about: "Switch how the site looks.",
    words: "theme mode night day colour color appearance switch",
    icon: SunMoon,
    keys: "theme",
    run: switchTheme,
  },
  ...(document.getElementById("guide")
    ? [
        {
          id: "do:guide",
          title: "Guide",
          about: "What every tool and setting does, with examples.",
          words: "help manual how docs explain learn question",
          icon: BookOpen,
          run: () => openHelp(),
        },
      ]
    : []),
  ...(isDesktop()
    ? [
        {
          id: "do:shortcuts",
          title: "Keyboard shortcuts",
          about: "Every key, and a switch to turn the single ones off.",
          words: "keys hotkeys keyboard help",
          icon: Keyboard,
          keys: "shortcuts" as const,
          run: () => showOverlay("shortcuts"),
        },
      ]
    : []),
];
