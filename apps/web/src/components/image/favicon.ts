import { z } from "zod";

import { ico } from "./ico";
import { context, scaleDown } from "./picture";

export const zFavicon = z.object({
  name: z.string().max(60).default("My site"),
  fit: z.enum(["whole", "fill"]).default("whole"),
  filled: z.boolean().default(false),
  background: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .default("#ffffff"),
  /** Both in percent of the icon's side. */
  padding: z.number().int().min(0).max(40).default(0),
  radius: z.number().int().min(0).max(50).default(0),
});
export type Favicon = z.infer<typeof zFavicon>;

/** Launchers may cut a maskable icon down to a circle of 80%, so the picture stays inside it. */
const MASK_PADDING = 14;

function draw(
  source: OffscreenCanvas,
  side: number,
  { fit, filled, background, padding, radius }: Favicon,
) {
  const canvas = new OffscreenCanvas(side, side);
  const ctx = context(canvas);
  ctx.beginPath();
  ctx.roundRect(0, 0, side, side, (side * radius) / 100);
  ctx.clip();
  if (filled) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, side, side);
  }
  const room = side * (1 - (2 * padding) / 100);
  const pick = fit === "fill" ? Math.max : Math.min;
  const scale = pick(room / source.width, room / source.height);
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const edge = (side - room) / 2;
  ctx.beginPath();
  ctx.rect(edge, edge, room, room);
  ctx.clip();
  ctx.drawImage(
    scale < 1 ? scaleDown(source, width, height) : source,
    (side - width) / 2,
    (side - height) / 2,
    width,
    height,
  );
  return canvas;
}

async function png(canvas: OffscreenCanvas, name: string) {
  const blob = await canvas.convertToBlob({ type: "image/png" });
  return new File([blob], name, { type: "image/png" });
}

export type IconSet = Awaited<ReturnType<typeof makeIcons>>;

export async function makeIcons(source: OffscreenCanvas, options: Favicon) {
  const plain = (side: number, name: string) =>
    png(draw(source, side, options), name);
  const tabs = await Promise.all(
    [16, 32, 48].map(async (size) => {
      const file = await plain(size, "tab.png");
      return { size, file, png: await file.bytes() };
    }),
  );
  // iPhones round the corners themselves and show clear parts as black.
  const square = { ...options, filled: true, radius: 0 };
  const [apple, small, large, maskable] = await Promise.all([
    png(draw(source, 180, square), "apple-touch-icon.png"),
    plain(192, "icon-192.png"),
    plain(512, "icon-512.png"),
    png(
      draw(source, 512, {
        ...square,
        padding: Math.max(MASK_PADDING, options.padding),
      }),
      "icon-maskable-512.png",
    ),
  ]);
  const icon = (file: File, side: number, purpose?: string) => ({
    src: `/${file.name}`,
    sizes: `${side}x${side}`,
    type: "image/png",
    ...(purpose && { purpose }),
  });
  const manifest = {
    name: options.name,
    short_name: options.name,
    icons: [
      icon(small, 192),
      icon(large, 512),
      icon(maskable, 512, "maskable"),
    ],
    theme_color: options.background,
    background_color: options.background,
    display: "standalone",
  };
  return {
    ico: ico(tabs),
    tabs,
    apple,
    small,
    large,
    maskable,
    manifest: new File(
      [JSON.stringify(manifest, null, 2)],
      "site.webmanifest",
      { type: "application/manifest+json" },
    ),
  };
}

export const iconFiles = (set: IconSet) => [
  set.ico,
  set.apple,
  set.small,
  set.large,
  set.maskable,
  set.manifest,
];

export const ICON_HTML = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;
