import { z } from "zod";

import { defineTools, IMAGE_TYPES, PDF_TYPE, zColor, zPages } from "./common";

const one = { accept: [PDF_TYPE], minFiles: 1, maxFiles: 1 };

/** The options of every PDF tool: checked by the API, kept in the URL by the web app, read by the Rust engine. */
export const PDF_TOOLS = defineTools({
  merge: {
    accept: [PDF_TYPE],
    minFiles: 2,
    maxFiles: 30,
    options: z.object({ bookmarks: z.boolean().default(true) }),
  },
  split: {
    ...one,
    options: z.object({
      mode: z.enum(["ranges", "every", "single"]).default("ranges"),
      ranges: zPages,
      every: z.number().int().min(1).max(500).default(1),
    }),
  },
  organize: {
    ...one,
    options: z.object({
      /** New page order. `3r90` is page 3 turned 90°, `b` is a blank page. Empty keeps the file as it is. */
      pages: z
        .string()
        .max(12_000)
        .regex(/^((\d+(r(90|180|270))?|b)(,(\d+(r(90|180|270))?|b))*)?$/)
        .default(""),
    }),
  },
  rotate: {
    ...one,
    options: z.object({
      angle: z.literal([90, 180, 270]).default(90),
      pages: zPages,
    }),
  },
  crop: {
    ...one,
    options: z.object({
      top: z.number().min(0).max(45).default(0),
      right: z.number().min(0).max(45).default(0),
      bottom: z.number().min(0).max(45).default(0),
      left: z.number().min(0).max(45).default(0),
      pages: zPages,
    }),
  },
  compress: {
    ...one,
    options: z.object({
      dpi: z.number().int().min(50).max(300).default(130),
      quality: z.number().int().min(20).max(95).default(68),
      grayscale: z.boolean().default(false),
    }),
  },
  unlock: { ...one, options: z.object({}) },
  protect: {
    ...one,
    options: z.object({
      print: z.boolean().default(true),
      copy: z.boolean().default(false),
      edit: z.boolean().default(false),
    }),
  },
  "images-to-pdf": {
    accept: IMAGE_TYPES,
    minFiles: 1,
    maxFiles: 60,
    options: z.object({
      page: z.enum(["fit", "a4", "letter"]).default("a4"),
      orientation: z.enum(["auto", "portrait", "landscape"]).default("auto"),
      margin: z.number().int().min(0).max(100).default(24),
      fit: z.enum(["contain", "cover"]).default("contain"),
    }),
  },
  "pdf-to-images": {
    ...one,
    options: z.object({
      format: z.enum(["png", "jpeg"]).default("png"),
      dpi: z.number().int().min(72).max(300).default(150),
      quality: z.number().int().min(20).max(100).default(85),
      pages: zPages,
    }),
  },
  watermark: {
    ...one,
    options: z.object({
      text: z.string().max(80).default("CONFIDENTIAL"),
      size: z.number().int().min(8).max(200).default(56),
      opacity: z.number().int().min(5).max(100).default(18),
      angle: z.number().int().min(-90).max(90).default(-35),
      color: zColor.default("#e5484d"),
      layout: z.enum(["center", "tile"]).default("center"),
      pages: zPages,
    }),
  },
  "page-numbers": {
    ...one,
    options: z.object({
      position: z.enum(["tl", "tc", "tr", "bl", "bc", "br"]).default("bc"),
      format: z.enum(["n", "n-of-total", "page-n"]).default("n"),
      start: z.number().int().min(0).max(9999).default(1),
      size: z.number().int().min(6).max(36).default(11),
      margin: z.number().int().min(8).max(100).default(28),
      color: zColor.default("#333333"),
      pages: zPages,
    }),
  },
  "n-up": {
    ...one,
    options: z.object({
      perSheet: z.literal([2, 4, 6, 9]).default(4),
      page: z.enum(["a4", "letter"]).default("a4"),
      gap: z.number().int().min(0).max(40).default(12),
      border: z.boolean().default(true),
    }),
  },
  "extract-text": { ...one, options: z.object({ pages: zPages }) },
  metadata: {
    ...one,
    options: z.object({
      strip: z.boolean().default(false),
      title: z.string().max(300).default(""),
      author: z.string().max(300).default(""),
      subject: z.string().max(300).default(""),
      keywords: z.string().max(600).default(""),
    }),
  },
  repair: { ...one, options: z.object({}) },
});

export type PdfTool = keyof typeof PDF_TOOLS;
export type PdfOptions<T extends PdfTool> = z.infer<
  (typeof PDF_TOOLS)[T]["options"]
>;
export const isPdfTool = (id: string): id is PdfTool =>
  Object.hasOwn(PDF_TOOLS, id);
