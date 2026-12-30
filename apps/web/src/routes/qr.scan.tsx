import { createFileRoute } from "@tanstack/react-router";

import { QrReader } from "@/components/qr/scan/qr-reader";
import { toolHead } from "@/lib/tool-head";

export const Route = createFileRoute("/qr/scan")({
  head: toolHead("/qr/scan"),
  component: QrReader,
});
