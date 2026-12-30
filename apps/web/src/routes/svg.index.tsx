import { createFileRoute } from "@tanstack/react-router";

import { SectionPage } from "@/components/shell/section-page";
import { sectionHead } from "@/lib/tool-head";

export const Route = createFileRoute("/svg/")({
  head: sectionHead("svg"),
  component: () => <SectionPage id="svg" />,
});
