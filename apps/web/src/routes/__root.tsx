import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  useLocation,
} from "@tanstack/react-router";
import { Fragment, lazy, Suspense } from "react";

import { Guide } from "@/components/help/guide";
import { CommandMenu } from "@/components/shell/command-menu";
import { Dock } from "@/components/shell/dock";
import { GridCanvas } from "@/components/shell/grid-canvas";
import { buttonClass } from "@/components/ui/button";
import { usePageKey } from "@/hooks/use-page-key";
import { findTool, sectionOf } from "@/lib/catalog";
import { useCanvas } from "@/stores/canvas-store";

const StatusPill = lazy(() => import("@/components/offline/status-pill"));
const AboutPage = lazy(() => import("@/components/shell/about-page"));
const Toaster = lazy(() =>
  import("sonner").then((m) => ({ default: m.Toaster })),
);

function Root() {
  const path = useLocation({ select: (l) => l.pathname });
  const section = sectionOf(path);
  const pageKey = usePageKey();
  const pageColor = useCanvas((s) => s.color);
  return (
    <div
      data-section={section?.id}
      data-page={section?.id === "draw" ? pageColor : undefined}
      className="isolate md:pl-24"
    >
      <HeadContent />
      <GridCanvas />
      <Dock />
      <main
        className={
          section?.id === "draw"
            ? ""
            : "mx-auto min-h-dvh max-w-[1500px] px-3 pt-3 pb-28 sm:px-5 md:py-6"
        }
      >
        <Fragment key={pageKey}>
          <Outlet />
        </Fragment>
        {section?.id !== "draw" && findTool(path) && (
          <Suspense>
            <AboutPage path={path} />
          </Suspense>
        )}
      </main>
      <CommandMenu />
      <Guide />
      <Suspense>
        <StatusPill />
        <Toaster position="top-center" theme="system" />
      </Suspense>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    component: Root,
    notFoundComponent: () => (
      <div className="grid min-h-[70dvh] place-items-center text-center">
        <div>
          <h1 className="font-display text-4xl font-semibold">
            Nothing on this part of the canvas
          </h1>
          <p className="mt-3 text-muted">The page moved, or never existed.</p>
          <Link to="/" className={buttonClass("primary", "mt-6")}>
            See all tools
          </Link>
        </div>
      </div>
    ),
  },
);
