import { ALL_TOOLS, findTool, type SectionId, sectionOf } from "@/lib/catalog";
import { SITE } from "@/lib/tool-head";

import { aboutTool } from "./about";
import { HEADS } from "./heads";

/** The same id hishivam.com uses, so search engines know both sites are by one person. */
const PERSON = { "@id": "https://hishivam.com/#person" };
const APP = `${SITE}/#app`;
const FREE = { "@type": "Offer", price: "0", priceCurrency: "INR" };

const KIND: Record<SectionId, string> = {
  pdf: "UtilitiesApplication",
  image: "MultimediaApplication",
  svg: "DesignApplication",
  qr: "UtilitiesApplication",
  links: "UtilitiesApplication",
  draw: "DesignApplication",
};

const crumbs = (steps: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: steps.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: SITE + path,
  })),
});

const list = (tools: typeof ALL_TOOLS) => ({
  "@type": "ItemList",
  itemListElement: tools.map(({ name, path }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    url: SITE + path,
  })),
});

/** What a page is, for search engines: https://schema.org */
export function graphOf(path: string) {
  const [, about] = HEADS[path]!;
  const url = SITE + path;
  const section = sectionOf(path);
  const tool = findTool(path);
  const info = aboutTool(path);
  const own: object[] = [];
  if (tool && section && info) {
    own.push(
      {
        "@type": "WebApplication",
        "@id": `${url}#tool`,
        name: tool.name,
        url,
        description: about,
        applicationCategory: KIND[section.id],
        operatingSystem: "Any",
        browserRequirements: "A current web browser",
        isAccessibleForFree: true,
        offers: FREE,
        author: PERSON,
        publisher: PERSON,
        isPartOf: { "@id": APP },
      },
      crumbs([
        ["Tools", "/"],
        ...(tool.path === `/${section.id}`
          ? []
          : [[section.name, `/${section.id}`] as [string, string]]),
        [tool.name, path],
      ]),
      {
        "@type": "FAQPage",
        mainEntity: info.questions.map(([name, answer]) => ({
          "@type": "Question",
          name,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    );
  } else if (section) {
    own.push(
      crumbs([
        ["Tools", "/"],
        [section.name, path],
      ]),
      list(ALL_TOOLS.filter((t) => t.section === section.id)),
    );
  } else own.push(list(ALL_TOOLS));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        url: `${SITE}/`,
        name: "Hishivam Tools",
        publisher: PERSON,
      },
      {
        "@type": "WebApplication",
        "@id": APP,
        name: "Hishivam Tools",
        url: `${SITE}/`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: FREE,
        author: PERSON,
        publisher: PERSON,
        sameAs: [
          "https://hishivam.com/projects/tools/",
          "https://github.com/sivm99/tools",
        ],
      },
      {
        "@type": "Person",
        ...PERSON,
        name: "Shivam Shukla",
        url: "https://hishivam.com/",
      },
      ...own,
    ],
  };
}
