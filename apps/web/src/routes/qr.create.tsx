import { createFileRoute } from "@tanstack/react-router";

import { QrMaker } from "@/components/qr/make/qr-maker";
import { zQr } from "@/components/qr/make/schema";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

export const Route = createFileRoute("/qr/create")({
  ...toolSearch(zQr),
  head: toolHead("/qr/create"),
  component: QrMaker,
});
