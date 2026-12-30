declare const self: ServiceWorkerGlobalScope;

const { version, entry, shell, first, rest, keys } = self.BUILD;
const PREFIX = "tools-shell-";
const SHELL = PREFIX + version;
/** Shared by all versions, so an update only fetches what changed. */
const ASSETS = "tools-assets";
/** Kept in every shell cache: the asset keys of that version. */
const LIST = "/asset-list.json";
/** Marks a version that was already replaced once. */
const RETIRED = "/retired";

const files = [...first, ...rest];
const keyOf = (path: string) => keys[path] ?? path;

/** Not a redirect to elsewhere, not an error, and not index.html in place of a missing file. */
const isGood = (path: string, res: Response) =>
  res.ok &&
  res.type === "basic" &&
  (path === "/" || !res.headers.get("content-type")?.includes("text/html"));

async function saveAsset(cache: Cache, path: string, init?: RequestInit) {
  const key = keyOf(path);
  if (await cache.match(key, { ignoreVary: true })) return;
  const res = await fetch(path, init);
  if (!isGood(path, res)) throw new Error(`${path} isn't there`);
  await cache.put(key, res);
}

async function saveShellFile(cache: Cache, path: string) {
  const res = await fetch(path, { cache: "reload" });
  if (!isGood(path, res)) throw new Error(`${path} isn't there`);
  if (path === "/" && !(await res.clone().text()).includes(entry))
    throw new Error("The page is from another version");
  await cache.put(path, res);
}

export async function installShell() {
  const [pages, assets] = await Promise.all([
    caches.open(SHELL),
    caches.open(ASSETS),
  ]);
  await Promise.all([
    ...shell.map((path) => saveShellFile(pages, path)),
    ...first.map((path) => saveAsset(assets, path)),
    pages.put(LIST, Response.json(files.map(keyOf))),
  ]);
}

/**
 * The version before this one stays for one more round: another tab may still be open with it and
 * need a tool it hasn't loaded yet.
 */
export async function dropOldVersions() {
  const keep = new Set(files.map(keyOf));
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === SHELL) continue;
    const old = await caches.open(name);
    if (await old.match(RETIRED)) {
      await caches.delete(name);
      continue;
    }
    const list = (await (await old.match(LIST))?.json()) as
      string[] | undefined;
    for (const key of list ?? []) keep.add(key);
    await old.put(RETIRED, new Response());
  }
  const assets = await caches.open(ASSETS);
  for (const request of await assets.keys()) {
    const { pathname, search } = new URL(request.url);
    if (!keep.has(pathname + search)) await assets.delete(request);
  }
}

/** Quietly fetches the tools that weren't opened yet, two at a time. */
export async function saveTools(used: string[], all: boolean) {
  const cache = await caches.open(ASSETS);
  const queue = new Set(used.filter((path) => files.includes(path)));
  if (all) for (const path of rest) queue.add(path);
  const paths = queue.values();
  const work = async () => {
    for (const path of paths) await saveAsset(cache, path, { priority: "low" });
  };
  await Promise.all([work(), work()]);
}

export const isAsset = (path: string) => /^\/(assets|wasm)\//.test(path);
export const isShellFile = (path: string) => shell.includes(path);
export const isEntry = (path: string) => path === entry;

export async function asset(event: FetchEvent, path: string) {
  const cache = await caches.open(ASSETS);
  const saved = await cache.match(keyOf(path), { ignoreVary: true });
  if (saved) return saved;
  const res = await fetch(event.request);
  if (isGood(path, res)) event.waitUntil(cache.put(keyOf(path), res.clone()));
  return res;
}

export const shellFile = async (path: string) =>
  (await caches.open(SHELL)).match(path, { ignoreVary: true });
