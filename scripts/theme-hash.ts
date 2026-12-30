import { join } from "node:path";

/** CSP hash of the one inline script in index.html. */
const html = await Bun.file(
  join(import.meta.dir, "../apps/web/index.html"),
).text();
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error("No inline script in index.html");
console.info(
  `sha256-${new Bun.CryptoHasher("sha256").update(script).digest("base64")}`,
);
