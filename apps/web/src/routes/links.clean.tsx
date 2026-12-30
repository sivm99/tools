import { createFileRoute } from "@tanstack/react-router";

import { LinkCleaner } from "@/components/links/link-cleaner";
import { zClean } from "@/components/links/schemas";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

export const Route = createFileRoute("/links/clean")({
  ...toolSearch(zClean),
  head: toolHead("/links/clean"),
  component: LinkCleaner,
});
