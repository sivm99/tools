import { z } from "zod";

export const zLinkRequest = z.object({
  url: z
    .url({ protocol: /^https?$/, message: "Enter a full http or https link" })
    .max(2048),
  slug: z
    .string()
    .trim()
    .regex(/^([a-zA-Z0-9_-]{3,40})?$/, "3 to 40 letters, numbers, - or _")
    .default(""),
});
export type LinkRequest = z.infer<typeof zLinkRequest>;
export type ShortLink = { shortUrl: string; slug: string; url: string };
