import {
  type SearchMiddleware,
  type SearchSchemaInput,
  stripSearchParams,
} from "@tanstack/react-router";
import type { z } from "zod";

/**
 * Route options that keep a tool's settings in the URL. A value that isn't valid falls back to its
 * default instead of breaking a bookmark, and defaults are left out of the address.
 */
export function toolSearch<S extends z.ZodObject>(schema: S) {
  type Values = z.infer<S>;
  const defaults = schema.parse({}) as Values;
  const validateSearch = (
    raw: { [K in keyof Values]?: Values[K] } & SearchSchemaInput,
  ): Values =>
    Object.fromEntries(
      Object.entries(schema.shape).map(([key, field]) => {
        const parsed = (field as z.ZodType).safeParse(
          (raw as Record<string, unknown>)[key],
        );
        return [
          key,
          parsed.success ? parsed.data : defaults[key as keyof Values],
        ];
      }),
    ) as Values;
  return {
    validateSearch,
    search: {
      middlewares: [
        stripSearchParams(defaults as never) as SearchMiddleware<Values>,
      ],
    },
  };
}
