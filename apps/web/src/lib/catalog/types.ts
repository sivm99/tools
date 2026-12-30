import type { LucideIcon } from "lucide-react";

export type SectionId = "pdf" | "image" | "svg" | "qr" | "links" | "draw";
export type Tool = {
  /** Also the route. */
  path: string;
  name: string;
  /** One line under the title and on the cards: what you get. */
  does: string;
  icon: LucideIcon;
  /** Extra words people search for. */
  words?: string;
  /** Works on the device, so it needs no connection. */
  local?: true;
};
export type Section = {
  id: SectionId;
  name: string;
  does: string;
  icon: LucideIcon;
  tools: Tool[];
};
