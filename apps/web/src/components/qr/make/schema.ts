import { z } from "zod";

import { zContent } from "../content/schema";
import { zStyle } from "../draw/style";

export const GROUPS = [
  "shape",
  "colour",
  "logo",
  "frame",
  "scanning",
  "",
] as const;

export const zQr = z.object({
  ...zContent.shape,
  ...zStyle.shape,
  tab: z.enum(["content", "design", "save"]).default("content"),
  /** The open part of the design tab. */
  group: z.enum(GROUPS).default("shape"),
  format: z.enum(["png", "svg", "webp"]).default("png"),
  /** Width of the saved picture. */
  px: z.enum(["512", "1024", "2048", "4096"]).default("1024"),
  /** How far away people stand, in cm. */
  away: z.number().int().min(10).max(1000).default(30),
});
export type QrValues = z.infer<typeof zQr>;
