import { createFileRoute } from "@tanstack/react-router";

import { zUtm } from "@/components/links/utm";
import { UtmBuilder } from "@/components/links/utm-builder";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

export const Route = createFileRoute("/links/utm")({
  ...toolSearch(zUtm),
  head: toolHead("/links/utm"),
  component: UtmBuilder,
});
