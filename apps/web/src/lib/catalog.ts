import { image } from "./catalog/image";
import { draw, links, qr } from "./catalog/more";
import { pdf } from "./catalog/pdf";
import { svg } from "./catalog/svg";
import type { Section } from "./catalog/types";

export type { Section, SectionId, Tool } from "./catalog/types";

export const SECTIONS: Section[] = [pdf, image, svg, qr, links, draw];

export const ALL_TOOLS = SECTIONS.flatMap((section) =>
  section.tools.map((tool) => ({ ...tool, section: section.id })),
);

export function findTool(path: string) {
  const clean = path.replace(/\/$/, "");
  return ALL_TOOLS.find((tool) => tool.path === clean);
}

export const sectionOf = (path: string) =>
  SECTIONS.find((section) => path.split("/")[1] === section.id);
