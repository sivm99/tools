import { findTool, type SectionId, SECTIONS } from "./catalog";

const head = (path: string, name: string, does: string) => () => ({
  meta: [
    { title: `${name} · Tools by Hishivam` },
    { name: "description", content: does },
  ],
  links: [{ rel: "canonical", href: `https://tools.hishivam.com${path}` }],
});

/** Title, description and canonical address of a tool page. */
export function toolHead(path: string) {
  const tool = findTool(path)!;
  return head(path, tool.name, tool.does);
}

export function sectionHead(id: SectionId) {
  const section = SECTIONS.find((s) => s.id === id)!;
  return head(`/${id}`, `${section.name} tools`, section.does);
}
