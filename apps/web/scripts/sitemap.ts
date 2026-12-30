// Runs before every build, so a new tool is in the sitemap as soon as it is in the catalog.
import { join } from "node:path";

import { ALL_TOOLS, SECTIONS } from "../src/lib/catalog";

const SITE = "https://tools.hishivam.com";
const paths = new Set([
  "/",
  ...SECTIONS.map((section) => `/${section.id}`),
  ...ALL_TOOLS.map((tool) => tool.path),
]);
const urls = [...paths].map((path) => `  <url><loc>${SITE}${path}</loc></url>`);
await Bun.write(
  join(import.meta.dir, "../public/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`,
);
console.info(`sitemap: ${urls.length} addresses`);
