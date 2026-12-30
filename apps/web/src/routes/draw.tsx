import { createFileRoute } from "@tanstack/react-router";

import { DrawApp } from "@/components/draw/draw-app";
import { toolHead } from "@/lib/tool-head";

export const Route = createFileRoute("/draw")({
  head: toolHead("/draw"),
  component: DrawApp,
});
