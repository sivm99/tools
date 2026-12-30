import { createFileRoute } from "@tanstack/react-router";

import { LinkShortener } from "@/components/links/link-shortener";
import { zShorten } from "@/components/links/schemas";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

export const Route = createFileRoute("/links/shorten")({
  ...toolSearch(zShorten),
  head: toolHead("/links/shorten"),
  component: LinkShortener,
});
