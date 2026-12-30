import { findTool } from "@/lib/catalog";

import type { Findable } from "./rank";

/** A tool that is already set up: every setting is in the URL, so a link can hold a whole job. */
export type Ready = Findable & {
  id: string;
  path: string;
  search: Record<string, string | number | boolean>;
  /** Offered before anything is typed. */
  popular?: boolean;
};

type Row = [
  title: string,
  search: Ready["search"],
  words?: string,
  popular?: "popular" | undefined,
];

const LINKS: Record<string, Row[]> = {
  "/image/compress": [
    ...[20, 50, 100, 200, 500].map((kb): Row => [
      `Compress photo to ${kb} KB`,
      { by: "size", targetKb: kb },
      "image picture reduce shrink size under form upload signature",
      kb === 200 ? "popular" : undefined,
    ]),
    [
      "Photo under 1 MB",
      { by: "size", targetKb: 1000 },
      "image compress reduce size",
    ],
  ],
  "/image/convert": [
    ["Convert to WebP", { format: "webp" }, "jpg png to webp image photo"],
    ["PNG to JPG", { format: "jpeg" }, "convert jpeg image photo"],
    ["WebP to JPG", { format: "jpeg" }, "convert jpeg image photo"],
    ["HEIC to JPG", { format: "jpeg" }, "iphone convert jpeg photo"],
    ["JPG to PNG", { format: "png" }, "convert jpeg image photo"],
  ],
  "/image/resize": [
    [
      "Passport size photo",
      { width: 413, height: 531 },
      "35x45 mm visa id picture resize",
    ],
    ["Full HD picture", { width: 1920, height: 1080 }, "1920 1080 wallpaper"],
    [
      "Instagram post size",
      { width: 1080, height: 1080 },
      "square 1080 insta photo",
    ],
    [
      "Story size",
      { width: 1080, height: 1920 },
      "instagram whatsapp status reel 1080 1920",
    ],
    [
      "Half the size",
      { by: "percent", percent: 50 },
      "resize image 50 smaller",
    ],
  ],
  "/image/crop": [
    ["Crop to a square", { ratio: "1:1" }, "image photo 1:1 profile"],
    ["Crop to a circle", { circle: true }, "round profile picture dp avatar"],
    ["Crop to passport shape", { ratio: "35:45" }, "passport size photo 35 45"],
    ["Crop to 16:9", { ratio: "16:9" }, "wide youtube thumbnail"],
  ],
  "/image/adjust": [
    [
      "Black and white photo",
      { saturation: 0 },
      "grayscale greyscale image picture",
    ],
  ],
  "/image/rotate": [
    ["Mirror a picture", { flop: true }, "flip image photo selfie"],
    ["Turn a picture upside down", { rotate: 180 }, "rotate image 180"],
  ],
  "/pdf/images-to-pdf": [
    [
      "JPG to PDF",
      { page: "a4" },
      "photo image picture jpeg png scan a4",
      "popular",
    ],
    [
      "Photos to PDF, no margins",
      { page: "fit", margin: 0 },
      "image jpg borderless",
    ],
  ],
  "/pdf/pdf-to-images": [
    ["PDF to JPG", { format: "jpeg" }, "jpeg image photo picture", "popular"],
    ["PDF to PNG", { format: "png" }, "image picture"],
    [
      "PDF to sharp pictures for print",
      { format: "png", dpi: 300 },
      "300 dpi high quality image",
    ],
  ],
  "/pdf/compress": [
    [
      "Smallest PDF",
      { dpi: 72, quality: 40 },
      "compress shrink reduce tiny email whatsapp size",
    ],
    [
      "Black and white PDF",
      { grayscale: true },
      "grayscale greyscale compress print ink",
    ],
  ],
  "/pdf/split": [
    [
      "One PDF for every page",
      { mode: "single" },
      "split separate single extract",
    ],
    ["Split every 2 pages", { mode: "every", every: 2 }, "cut pdf parts"],
  ],
  "/pdf/rotate": [
    ["Turn a PDF upside down", { angle: 180 }, "rotate 180 flip"],
    ["Turn a PDF left", { angle: 270 }, "rotate anticlockwise 270"],
  ],
  "/pdf/n-up": [2, 4, 6, 9].map((n): Row => [
    `${n} pages per sheet`,
    { perSheet: n },
    "print n-up pdf paper save handout slides",
  ]),
  "/pdf/page-numbers": [
    [
      "Page 1 of 10",
      { format: "n-of-total" },
      "page numbers total numbering pdf",
    ],
  ],
  "/pdf/watermark": [
    ["Stamp DRAFT on a PDF", { text: "DRAFT" }, "watermark text"],
    [
      "Watermark all over the page",
      { layout: "tile" },
      "tile repeat pdf stamp pattern",
    ],
  ],
  "/pdf/metadata": [
    [
      "Wipe a PDF's hidden details",
      { strip: true },
      "metadata remove author private strip",
    ],
  ],
  "/svg/trace": [
    [
      "Trace in black and white",
      { mode: "bw" },
      "vectorize logo signature svg stencil",
    ],
  ],
  "/svg/to-image": [
    ["SVG to PNG", { format: "png" }, "convert export picture transparent"],
    ["SVG to JPG", { format: "jpeg" }, "convert export picture jpeg"],
    ["App icon sizes from an SVG", { by: "icons" }, "png ios android icons"],
  ],
  "/svg/to-code": [
    ["SVG to React component", { as: "react" }, "jsx tsx code"],
    ["SVG to CSS background", { as: "css" }, "code data uri"],
  ],
  "/svg/shapes": [
    ["Blob maker", { kind: "blob" }, "svg shape background"],
    ["Wave maker", { kind: "waves" }, "svg shape background divider footer"],
  ],
  "/qr/create": [
    [
      "UPI QR",
      { type: "upi" },
      "gpay google pay phonepe paytm bhim payment money code shop",
      "popular",
    ],
    [
      "QR for Wi-Fi",
      { type: "wifi" },
      "wifi password internet router guest code",
      "popular",
    ],
    ["QR for a contact", { type: "contact" }, "vcard business visiting card"],
    ["QR for WhatsApp", { type: "whatsapp" }, "chat message code"],
    ["QR to call a number", { type: "phone" }, "telephone mobile code"],
    ["QR for an email", { type: "email" }, "mail code"],
    ["QR for a place", { type: "map" }, "location google maps address"],
    ["QR for an event", { type: "event" }, "calendar date invite wedding"],
  ],
};

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const READY: Ready[] = Object.entries(LINKS).flatMap(([path, rows]) =>
  rows.map(([title, search, words, popular]) => ({
    id: `ready:${slug(title)}`,
    title,
    about: `Opens ${findTool(path)?.name}, already set.`,
    words,
    path,
    search,
    popular: !!popular,
  })),
);

const LEAST_KB = 5;
const MOST_KB = 20_000;

/** "photo under 150kb" is a job too, whatever the number. PDFs have no exact size to aim for. */
export function sizeJob(text: string): Ready | null {
  const [, number, unit] = /(\d+(?:\.\d+)?)\s*(kb|mb)\b/i.exec(text) ?? [];
  if (!number || !unit || /pdf/i.test(text)) return null;
  const isMb = unit.toLowerCase() === "mb";
  const kb = Math.round(Number(number) * (isMb ? 1000 : 1));
  if (kb < LEAST_KB || kb > MOST_KB) return null;
  return {
    id: `ready:compress-photo-to-${kb}-kb`,
    title: `Compress photo to ${number} ${unit.toUpperCase()}`,
    about: "Opens Compress image, already set.",
    path: "/image/compress",
    search: { by: "size", targetKb: kb },
  };
}
