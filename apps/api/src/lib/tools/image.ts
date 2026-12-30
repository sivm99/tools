import { z } from "zod";

import { IMAGE_TYPES } from "./common";

export const zQuality = z.number().int().min(1).max(100);
export const zSide = z.number().int().min(0).max(12_000);

/** Everything the image pipeline can do; each image tool exposes the part it is about. 0 means "not set". */
export const zImageOptions = z.object({
  format: z.enum(["keep", "jpeg", "png", "webp"]).default("keep"),
  quality: zQuality.default(80),
  lossless: z.boolean().default(false),
  progressive: z.boolean().default(true),
  /** PNG: reduce to this many colours. */
  colors: z.number().int().min(0).max(256).default(0),
  /** Lower the quality, then the size, until the file is at most this many KB. */
  targetKb: z.number().int().min(0).max(20_000).default(0),
  width: zSide.default(0),
  height: zSide.default(0),
  fit: z.enum(["inside", "fill"]).default("inside"),
  enlarge: z.boolean().default(false),
  rotate: z.literal([0, 90, 180, 270]).default(0),
  flip: z.boolean().default(false),
  flop: z.boolean().default(false),
  brightness: z.number().min(0.2).max(3).default(1),
  saturation: z.number().min(0).max(3).default(1),
});
export type ImageOptions = z.infer<typeof zImageOptions>;

export const IMAGE_ACCEPT = IMAGE_TYPES;
