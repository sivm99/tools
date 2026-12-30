// Redraws the icons and the picture shown when the site is shared. Needs a Mac and `bun run dev`:
// bun scripts/brand.ts
import { join } from "node:path";

const folder = join(import.meta.dir, "../public");
const mark = await Bun.file(join(folder, "favicon.svg")).text();

async function shoot(
  url: string,
  size: { width: number; height: number },
  prepare?: string,
) {
  await using view = new Bun.WebView(size);
  await view.navigate(url);
  if (prepare) await view.evaluate(prepare);
  return new Uint8Array(await (await view.screenshot()).arrayBuffer());
}

const save = async (
  name: string,
  png: Uint8Array,
  width: number,
  height: number,
) => {
  const bytes = await new Bun.Image(png).resize(width, height).png().bytes();
  await Bun.write(join(folder, name), bytes);
  console.info(`${name}: ${Math.round(bytes.length / 1024)} KB`);
};

/** `scale` leaves room for phones that cut icons into circles. */
async function icon(name: string, size: number, scale: number) {
  const square = mark.replace(' rx="7"', "");
  const art = square.replace(
    /(<rect[^>]+>)(.*)(<\/svg>)/,
    `$1<g transform="translate(16 16) scale(${scale}) translate(-16 -16)">$2</g>$3`,
  );
  const page = `<style>body{margin:0}svg{display:block;width:100vw}</style>${art}`;
  const png = await shoot(`data:text/html,${encodeURIComponent(page)}`, {
    width: 512,
    height: 512,
  });
  await save(name, png, size, size);
}

await icon("icon-180.png", 180, 1);
await icon("icon-192.png", 192, 1);
await icon("icon-512.png", 512, 1);
await icon("icon-maskable.png", 512, 0.78);

const share = await shoot(
  "http://localhost:3310/",
  { width: 1560, height: 819 },
  `(async () => {
    document.documentElement.dataset.theme = "dark";
    while (!document.querySelector("[data-frame=image] [data-readout]")?.textContent)
      await new Promise((done) => setTimeout(done, 100));
    document.querySelector("nav").remove();
    document.querySelector("main").parentElement.style.padding = "0";
    document.documentElement.style.overflow = "hidden";
    await new Promise((done) => setTimeout(done, 700));
  })()`,
);
await save("og.png", share, 1200, 630);
