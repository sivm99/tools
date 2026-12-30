import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { build, type Plugin, type Rolldown } from "vite";

const SOURCE = fileURLToPath(new URL("../src/sw/sw.ts", import.meta.url));
/** Wanted from anywhere, so they are saved before the tools. */
const EARLY = ["search", "map", "help"].map((name) => `/components/${name}/`);

const hash = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("hex").slice(0, 12);

async function compile() {
  const made = (await build({
    configFile: false,
    logLevel: "warn",
    publicDir: false,
    build: {
      write: false,
      rolldownOptions: {
        input: SOURCE,
        output: { format: "iife", entryFileNames: "sw.js" },
      },
    },
  })) as Rolldown.RolldownOutput;
  return made.output[0].code;
}

/** Files outside /assets keep their name, so their content becomes part of the cache key. */
async function publicFiles(dir: string) {
  const names = await readdir(dir, { recursive: true, withFileTypes: true });
  const files = names.filter(
    (file) => file.isFile() && !file.name.startsWith("."),
  );
  return Promise.all(
    files.map(async (file) => {
      const path = join(file.parentPath, file.name);
      return {
        path: path.slice(dir.length).replaceAll("\\", "/"),
        rev: hash(await readFile(path)),
      };
    }),
  );
}

/** The entry with everything it imports statically. */
function entryFiles(bundle: Rolldown.OutputBundle) {
  const found = new Set<string>();
  const visit = (name: string) => {
    const chunk = bundle[name];
    if (chunk?.type !== "chunk" || found.has(name)) return;
    found.add(name);
    for (const css of chunk.viteMetadata?.importedCss ?? []) found.add(css);
    chunk.imports.forEach(visit);
  };
  const entry = Object.values(bundle).find(
    (item) => item.type === "chunk" && item.isEntry,
  );
  if (!entry) throw new Error("No entry to save for offline use");
  visit(entry.fileName);
  return { entry: entry.fileName, found };
}

const isEarly = (item: Rolldown.OutputBundle[string] | undefined) => {
  if (item?.type !== "chunk") return EARLY.length;
  const at = EARLY.findIndex((part) =>
    item.moduleIds.some((id) => id.includes(part)),
  );
  return at < 0 ? EARLY.length : at;
};

const toPath = (name: string) => `/${name}`;

/** Builds src/sw into /sw.js, with the list of files of this build in front. */
export function serviceWorker(): Plugin {
  let publicDir = "";
  return {
    name: "tools:service-worker",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle: {
      order: "post",
      async handler(_options, bundle) {
        const [code, extra] = await Promise.all([
          compile(),
          publicFiles(publicDir),
        ]);
        const { entry, found } = entryFiles(bundle);
        const names = Object.keys(bundle);
        for (const name of names)
          if (/-latin-wght-normal.*\.woff2$/.test(name)) found.add(name);
        const rest = names
          .filter((name) => /\.(js|css)$/.test(name) && !found.has(name))
          .toSorted((a, b) => isEarly(bundle[a]) - isEarly(bundle[b]));
        const wasm = extra.filter(({ path }) => path.startsWith("/wasm/"));
        const icons = extra.filter(({ path }) =>
          /^\/(?!og\.).*\.(svg|png|ico|webmanifest)$/.test(path),
        );
        const html = bundle["index.html"];
        const files = {
          entry: `/${entry}`,
          shell: ["/", ...icons.map(({ path }) => path)],
          first: [...found].map(toPath),
          rest: [...rest.map(toPath), ...wasm.map(({ path }) => path)],
          keys: Object.fromEntries(
            wasm.map(({ path, rev }) => [path, `${path}?v=${rev}`]),
          ),
        };
        const version = hash(
          JSON.stringify([
            code,
            files,
            icons,
            html?.type === "asset" && String(html.source),
          ]),
        );
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `self.BUILD=${JSON.stringify({ version, ...files })};\n${code}`,
        });
      },
    },
  };
}
