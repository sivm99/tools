import { createFileRoute } from "@tanstack/react-router";

import { SectionPage } from "@/components/shell/section-page";
import { sectionHead } from "@/lib/tool-head";

export const Route = createFileRoute("/links/")({
  head: sectionHead("links"),
  component: () => <SectionPage id="links" />,
});
