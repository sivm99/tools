// Runs after `vite build`: gives every address its own HTML, with its title, its words and what it is in
// JSON-LD, for search engines and link previews that don't run scripts. React takes the page over from there.
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

import { renderToStaticMarkup } from "react-dom/server";

import { AboutTool, type LinkTo } from "../src/components/shell/about-tool";
import { MadeBy } from "../src/components/shell/made-by";
import { ALL_TOOLS, findTool, SECTIONS } from "../src/lib/catalog";
import { aboutTool } from "../src/lib/seo/about";
import { HEADS, UNLISTED } from "../src/lib/seo/heads";
import { graphOf } from "../src/lib/seo/structured";
import { SITE } from "../src/lib/tool-head";

const dist = join(import.meta.dir, "../dist");
const template = await Bun.file(join(dist, "index.html")).text();

const A: LinkTo = ({ to, children }) => <a href={to}>{children}</a>;

const Tools = ({ of }: { of: (typeof SECTIONS)[number] }) => (
  <ul>
    {of.tools.map((tool) => (
      <li key={tool.path}>
        <a href={tool.path}>{tool.name}</a>: {tool.does}
      </li>
    ))}
  </ul>
);

function Words({ path }: { path: string }) {
  const tool = findTool(path);
  const section = SECTIONS.find(({ id }) => path === `/${id}`);
  const [title, about] = HEADS[path]!;
  return (
    <main>
      <h1>{tool?.name ?? (section ? `${section.name} tools` : title)}</h1>
      <p>{about}</p>
      {tool && <AboutTool path={path} To={A} />}
      {!tool &&
        (section ? [section] : SECTIONS).map((s) => (
          <section key={s.id}>
            <h2>
              <a href={`/${s.id}`}>{s.name}</a>
            </h2>
            <p>{s.does}</p>
            <Tools of={s} />
          </section>
        ))}
      {!tool && <MadeBy />}
    </main>
  );
}

const text = (value: string) => Bun.escapeHTML(value);

function headOf(path: string) {
  const [title, about] = HEADS[path]!;
  const url = `${SITE}${path}`;
  const image = `${SITE}/og.png`;
  const meta = (kind: string, name: string, content: string) =>
    `<meta ${kind}="${name}" content="${text(content)}" />`;
  return [
    `<title data-first>${text(title)}</title>`,
    `<meta data-first name="description" content="${text(about)}" />`,
    `<link data-first rel="canonical" href="${url}" />`,
    meta(
      "name",
      "robots",
      UNLISTED.has(path) ? "noindex" : "index, follow, max-image-preview:large",
    ),
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", "Hishivam Tools"),
    meta("property", "og:title", title),
    meta("property", "og:description", about),
    meta("property", "og:url", url),
    meta("property", "og:image", image),
    meta("property", "og:image:width", "1200"),
    meta("property", "og:image:height", "630"),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:creator", "@sivm99"),
    `<script type="application/ld+json">${JSON.stringify(graphOf(path)).replaceAll("<", "\\u003c")}</script>`,
    "<noscript><style>#words{visibility:visible!important}</style></noscript>",
  ].join("\n    ");
}

const FIRST = /<!-- scripts\/pages[\s\S]*?<\/title>/;
const EMPTY = '<div id="app"></div>';
if (!FIRST.test(template) || !template.includes(EMPTY))
  throw new Error("index.html no longer has the places this script fills in");

/** Kept out of sight until the app is there, or the words would jump away under a reader's eyes. */
const pageOf = (head: string, words: string) =>
  template
    .replace(FIRST, () => head)
    .replace(
      EMPTY,
      () =>
        `<div id="app"><div id="words" style="visibility:hidden">${words}</div></div>`,
    );

const paths = [
  "/",
  ...new Set([
    ...SECTIONS.map(({ id }) => `/${id}`),
    ...ALL_TOOLS.map((tool) => tool.path),
  ]),
];
for (const path of paths) {
  const file = join(dist, path === "/" ? "index.html" : `${path}.html`);
  await mkdir(dirname(file), { recursive: true });
  await Bun.write(
    file,
    pageOf(headOf(path), renderToStaticMarkup(<Words path={path} />)),
  );
}
await Bun.write(
  join(dist, "404.html"),
  template.replace(
    FIRST,
    '<title data-first>Page not found | Hishivam Tools</title>\n    <meta name="robots" content="noindex" />',
  ),
);

const listed = paths.filter((path) => !UNLISTED.has(path));
await Bun.write(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join("\n")}
</urlset>
`,
);

/** The same in Markdown, for AI assistants: https://llmstxt.org */
const tools = SECTIONS.map(
  (s) =>
    `## ${s.name}\n\n${s.tools
      .filter((tool) => !UNLISTED.has(tool.path))
      .map(
        (tool) =>
          `- [${tool.name}](${SITE}${tool.path}): ${HEADS[tool.path]![1]} ${aboutTool(tool.path)?.topic.limits ?? ""}`,
      )
      .join("\n")}`,
);
await Bun.write(
  join(dist, "llms.txt"),
  `# Hishivam Tools

> ${HEADS["/"]![1]}

Made by [Shivam Shukla](https://hishivam.com/). [How it is built](https://hishivam.com/projects/tools/), [source](https://github.com/sivm99/tools). Every setting of a tool is in its address, so a link opens it ready to use. There is no public API.

${tools.join("\n\n")}
`,
);
console.info(`pages: ${paths.length}, ${listed.length} in the sitemap`);
