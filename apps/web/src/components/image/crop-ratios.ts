import { z } from "zod";

import { WHOLE } from "./crop-math";

export const RATIOS = [
  { value: "free", label: "Free", ratio: null },
  { value: "1:1", label: "1:1", ratio: 1 },
  { value: "4:5", label: "4:5", ratio: 4 / 5 },
  { value: "3:2", label: "3:2", ratio: 3 / 2 },
  { value: "16:9", label: "16:9", ratio: 16 / 9 },
  { value: "9:16", label: "9:16", ratio: 9 / 16 },
  { value: "35:45", label: "Passport", ratio: 35 / 45 },
  { value: "own", label: "Custom", ratio: null },
] as const;

const zPart = z.number().int().min(0).max(12_000);

export const zCrop = z.object({
  box: z
    .string()
    .regex(/^(\d(\.\d+)?,){3}\d(\.\d+)?$/)
    .default(WHOLE),
  ratio: z
    .enum(["free", "1:1", "4:5", "3:2", "16:9", "9:16", "35:45", "own"])
    .default("free"),
  rw: zPart.default(4),
  rh: zPart.default(3),
  circle: z.boolean().default(false),
  /** Of the saved file, in pixels. 0 keeps every pixel. */
  width: zPart.default(0),
});
export type Crop = z.infer<typeof zCrop>;

export function ratioOf({ ratio, rw, rh, circle }: Crop) {
  if (circle) return 1;
  if (ratio === "own") return rw && rh ? rw / rh : null;
  return RATIOS.find((r) => r.value === ratio)?.ratio ?? null;
}
