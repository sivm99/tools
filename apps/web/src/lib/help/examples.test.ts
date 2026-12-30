import { describe, expect, test } from "bun:test";

import { PDF_TOOLS } from "$/lib/tools/pdf";

import { plan } from "@/components/image/crop-export";
import { zCrop } from "@/components/image/crop-ratios";
import { EMBEDS } from "@/components/image/embed";
import { write } from "@/components/image/palette-math";
import { outputSize } from "@/components/image/resize-math";
import { cleanLink } from "@/components/links/clean-link";
import { tagLink, tidyTag, zUtm } from "@/components/links/utm";
import { parseParts } from "@/components/pdf/page-spec";
import {
  arrangeSheet,
  pixelsAt,
  placePicture,
} from "@/components/pdf/sheet-layout";
import { partsOf } from "@/components/pdf/split-model";
import { toRupees, toUrl, toWhatsApp } from "@/components/qr/content/fields";
import { buildMatrix } from "@/components/qr/draw/matrix";
import { plainStyle } from "@/components/qr/draw/style";
import { contrastOf, printWidth } from "@/components/qr/make/verdict";
import { shiftHue } from "@/components/svg/color";
import {
  ICON_SIZES,
  placeInside,
  targetSizes,
} from "@/components/svg/raster-size";
import { componentName } from "@/components/svg/to-code";

import image from "./topics/image";
import links from "./topics/links";
import pdf from "./topics/pdf";
import qr from "./topics/qr";
import shared from "./topics/shared";
import svg from "./topics/svg";
import type { Topic } from "./types";

const fields: Record<string, Topic> = {
  ...shared.fields,
  ...pdf.fields,
  ...image.fields,
  ...svg.fields,
  ...qr.fields,
  ...links.fields,
};
/** The example must say exactly what the real function answers. */
const says = (key: string, ...facts: (string | number)[]) => {
  for (const fact of facts)
    expect(fields[key]!.example, key).toContain(String(fact));
};
const size = ({ width, height }: { width: number; height: number }) =>
  `${width} × ${height}`;

const A4 = { width: 595.28, height: 841.89 };
const LETTER = { width: 612, height: 792 };
const PHOTO = { width: 4000, height: 3000 };
const cm = (points: number) => Number(((points / 72) * 2.54).toFixed(1));

describe("PDF examples", () => {
  test("choosing and splitting pages", () => {
    const pages = parseParts("1-3, 5, 8-", 9).parts.flat();
    expect(pages.map((page) => page + 1)).toEqual([1, 2, 3, 5, 8, 9]);
    says("#pages", "1, 2, 3, 5, 8 and 9");
    expect(partsOf("ranges", "5-3", 1, 6)).toEqual([[4, 3, 2]]);
    const lengths = partsOf("every", "", 5, 12).map((part) => part.length);
    says("/pdf/split#every", `${lengths.length} files`, "5, 5 and 2");
    expect(lengths).toEqual([5, 5, 2]);
  });

  test("sizes in centimetres", () => {
    expect([cm(A4.width), cm(A4.height)]).toEqual([21, 29.7]);
    says("/pdf/crop#top", cm(A4.height * 0.05), 29.7);
    says("/pdf/crop#left", cm(A4.width * 0.8));
    says("/pdf/crop#bottom", `${Math.round(cm(A4.height * 0.1))} cm`);
    says("/pdf/n-up#page", `${cm(LETTER.width)} × ${cm(LETTER.height)}`);
    says("/pdf/n-up#gap", `12 points are ${cm(12)} cm`);
    says("/pdf/images-to-pdf#margin", `24 points leave ${cm(24)} cm`);
    says("/pdf/page-numbers#margin", `28 points are ${cm(28)} cm`);
    says("/pdf/watermark#size", `${cm(56 * 0.718)} cm`);
  });

  test("pages on a sheet", () => {
    const options = PDF_TOOLS["n-up"].options.parse({});
    const shown = (gap: number) =>
      arrangeSheet({ ...options, gap }, [A4]).place(0, A4).width / A4.width;
    says("/pdf/n-up#perSheet", `${Math.ceil(10 / 4)} sheets`);
    says("/pdf/n-up#perSheet", `${Math.round(shown(options.gap) * 100)}%`);
    expect(shown(0)).toBeCloseTo(0.5);
  });

  test("pictures on a page", () => {
    const options = PDF_TOOLS["images-to-pdf"].options.parse({});
    const { sheet } = placePicture(
      { ...options, page: "fit", margin: 0 },
      { width: 1200, height: 800 },
    );
    says("/pdf/images-to-pdf#page", `${cm(sheet.width)} × ${cm(sheet.height)}`);
    const { area, picture } = placePicture(
      { ...options, orientation: "portrait", fit: "cover" },
      { width: 3000, height: 2000 },
    );
    const lost = Math.round((1 - area.width / picture.width) * 100);
    says("/pdf/images-to-pdf#fit", `${lost}%`);
  });

  test("dots per inch", () => {
    const at = (dpi: number) => pixelsAt(A4, dpi);
    says("/pdf/pdf-to-images#dpi", size(at(150)), size(at(300)));
    says("/pdf/compress#dpi", at(130).width.toLocaleString("en"));
  });
});

describe("image examples", () => {
  const box = { width: 0, height: 0, fit: "inside", enlarge: false } as const;

  test("resizing", () => {
    const { width, height } = outputSize(PHOTO, { ...box, width: 1200 });
    says("#width", width, height);
    const low = outputSize(PHOTO, { ...box, height: 600 });
    says("#height", low.width, low.height);
    says("/image/resize#by", size(outputSize(PHOTO, { ...box, width: 2000 })));
    says(
      "/image/resize#percent",
      size(outputSize(PHOTO, { ...box, width: 1000 })),
    );
    const square = { ...box, width: 1080, height: 1080 };
    says("/image/resize#fit", size(outputSize(PHOTO, square)));
    const small = { width: 600, height: 400 };
    const wide = { ...box, width: 1200 };
    says(
      "/image/resize#enlarge",
      size(outputSize(small, wide)),
      size(outputSize(small, { ...wide, enlarge: true })),
    );
  });

  test("cropping", () => {
    const crop = (options: object) => plan(zCrop.parse(options), PHOTO);
    says("/image/crop#ratio", size(crop({ ratio: "35:45" }).cut));
    says("/image/crop#width", size(crop({ ratio: "1:1", width: 600 }).saved));
  });

  test("writing colours and code", () => {
    expect(write([255, 0, 0], "hex")).toBe("#ff0000");
    expect(write([255, 0, 0], "rgb")).toContain("255 0 0");
    says("/image/palette#as", "#ff0000", "255 0 0");
    expect(EMBEDS.css("…")).toStartWith("background-image: url(");
  });
});

test("SVG examples", () => {
  const icon = { width: 24, height: 24 };
  const widths = targetSizes(icon, {
    by: "scale",
    scales: [1, 2, 3],
    width: 0,
    height: 0,
  }).map(({ width }) => width);
  expect(widths).toEqual([24, 48, 72]);
  says("/svg/to-image#scales", ...widths);
  says("/svg/to-image#by", ...ICON_SIZES);
  const square = { width: 512, height: 512 };
  says("/svg/to-image#padding", Math.floor(placeInside(icon, square, 10).x));
  says("/svg/to-code#name", componentName("arrow left"));
  says("/svg/recolor#hue", `#${shiftHue("ff0000", 120)}`);
});

describe("QR examples", () => {
  const ADDRESS = "https://tools.hishivam.com";
  const squares = (ecc: "M" | "H", ratio: number | null = null) =>
    buildMatrix(ADDRESS, { ...plainStyle, ecc }, ratio)!;

  test("what goes in", () => {
    says("/qr/create#url", toUrl("hishivam.com")!);
    says("/qr/create#amount", toRupees("1,499.5")!);
    says("/qr/create#phone", toWhatsApp("98765 43210")!);
  });

  test("squares, logo and print size", () => {
    const [plain, tough] = [squares("M").size, squares("H").size];
    says("/qr/create#ecc", `${plain} × ${plain}`, `${tough} × ${tough}`);
    const withLogo = squares("M", 1);
    says("/qr/create#logo", `${withLogo.size} × ${withLogo.size}`);
    const { width, height } = withLogo.hole!;
    says("/qr/create#logoSize", `${width} × ${height}`, plainStyle.logoSize);
    const edged = plain + 2 * plainStyle.quiet;
    says("/qr/create#quiet", `then ${edged} wide`);
    const print = printWidth({ size: plain, width: edged }, 100);
    says("/qr/create#away", `${print / 10} cm`);
    says("/qr/create#px", `${((1024 / 300) * 2.54).toFixed(1)} cm`);
  });

  test("contrast", () => {
    const { ratio } = contrastOf({ ...plainStyle, fg: "#000000" });
    says("/qr/create#fg", `${ratio}:1`);
  });
});

test("link examples", () => {
  const tagged = tagLink(
    zUtm.parse({ url: "https://example.com/menu", source: "whatsapp" }),
  );
  says("/links/utm#url", tagged!.url);
  says("/links/utm#tidy", tidyTag(" Diwali Sale "));
  says("/links/utm#campaign", tidyTag("Diwali Sale"));
  const { url } = cleanLink("https://example.com/shoes?size=42&fbclid=abc")!;
  says("/links/clean#url", `becomes ${url}.`);
});
