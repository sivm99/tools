import { createFileRoute } from "@tanstack/react-router";

import { SectionPage } from "@/components/shell/section-page";
import { sectionHead } from "@/lib/tool-head";

export const Route = createFileRoute("/image/")({
  head: sectionHead("image"),
  component: () => <SectionPage id="image" />,
});
