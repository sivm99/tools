import { z } from "zod";

export const zClean = z.object({ url: z.string().max(4000).default("") });

export const zShorten = z.object({
  url: z.string().max(2048).default(""),
  slug: z.string().max(40).default(""),
});
