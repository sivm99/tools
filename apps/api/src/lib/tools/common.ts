import { z } from "zod";

export const MB = 1024 * 1024;
export const MAX_FILE = 50 * MB;
export const MAX_REQUEST = 100 * MB;

/** Page selection such as `1-3,5,8-`. Empty means every page. */
export const zPages = z
  .string()
  .max(400)
  .regex(/^[\d\s,-]*$/, "Use page numbers like 1-3, 5")
  .default("");

export const zColor = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i, "Use a colour like #1a2b3c");

export const PDF_TYPE = "application/pdf";
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
];

export type ToolSpec<S extends z.ZodObject = z.ZodObject> = {
  options: S;
  accept: string[];
  minFiles: number;
  maxFiles: number;
};

export const defineTools = <T extends Record<string, ToolSpec>>(tools: T) =>
  tools;

/** Passwords travel in their own form field, so they never reach a URL or a log. */
export const zSecrets = z
  .object({
    passwords: z.array(z.string().max(256).nullable()).max(60).default([]),
    newPassword: z.string().max(127).default(""),
    ownerPassword: z.string().max(127).default(""),
  })
  .prefault({});
export type Secrets = z.infer<typeof zSecrets>;
