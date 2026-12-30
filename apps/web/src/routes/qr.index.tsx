import { createFileRoute } from "@tanstack/react-router";

import { SectionPage } from "@/components/shell/section-page";
import { sectionHead } from "@/lib/tool-head";

export const Route = createFileRoute("/qr/")({
  head: sectionHead("qr"),
  component: () => <SectionPage id="qr" />,
});
