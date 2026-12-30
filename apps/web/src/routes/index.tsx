import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/components/home/home-page";
import { toolHead } from "@/lib/tool-head";

export const Route = createFileRoute("/")({
  head: toolHead("/"),
  component: HomePage,
});
