import { createFileRoute } from "@tanstack/react-router";

import { SectionPage } from "@/components/shell/section-page";
import { sectionHead } from "@/lib/tool-head";

export const Route = createFileRoute("/pdf/")({
  head: sectionHead("pdf"),
  component: () => <SectionPage id="pdf" />,
});
