import { z } from "zod";

/** Raster image → SVG paths (vtracer). */
export const zTraceOptions = z.object({
  mode: z.enum(["color", "bw"]).default("color"),
  curve: z.enum(["spline", "polygon", "pixel"]).default("spline"),
  /** Drop patches smaller than this many pixels. */
  speckle: z.number().int().min(0).max(64).default(4),
  /** Significant bits per colour channel. */
  precision: z.number().int().min(1).max(8).default(6),
  /** Colour difference between layers. */
  layers: z.number().int().min(0).max(128).default(16),
  corner: z.number().int().min(0).max(180).default(60),
});
export type TraceOptions = z.infer<typeof zTraceOptions>;
