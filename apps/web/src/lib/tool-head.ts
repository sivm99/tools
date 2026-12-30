import type { SectionId } from "./catalog";
import { HEADS } from "./seo/heads";

export const SITE = "https://tools.hishivam.com";

/** Title, description and canonical address of a page. The build writes the same into its HTML. */
export const toolHead = (path: string) => () => {
  const [title, about] = HEADS[path]!;
  return {
    meta: [{ title }, { name: "description", content: about }],
    links: [{ rel: "canonical", href: `${SITE}${path}` }],
  };
};

export const sectionHead = (id: SectionId) => toolHead(`/${id}`);
