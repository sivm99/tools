import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { RouteError } from "./components/offline/route-error";
import { ApiError } from "./lib/api";
import { startShortcuts } from "./lib/shortcuts/start";
import { routeTree } from "./routeTree.gen";
import { startTheme } from "./stores/theme-store";
import { countTools } from "./stores/used-store";
import { resetView } from "./stores/view-store";

import "./styles.css";

// Offline, a tool that isn't saved yet must not reload the page: that would lose the open files.
window.addEventListener("vite:preloadError", (e) => {
  if (!navigator.onLine) e.preventDefault();
});
window.addEventListener("load", () => {
  void import("./lib/offline/start").then((m) => m.startOffline());
});

startTheme();
// The router writes its own for each page.
for (const tag of document.querySelectorAll("[data-first]")) tag.remove();

const queryClient = new QueryClient({
  defaultOptions: {
    // "online" would leave work hanging without a word when the connection drops.
    mutations: { networkMode: "always" },
    queries: {
      networkMode: "always",
      refetchOnReconnect: true,
      staleTime: Number.POSITIVE_INFINITY,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (count, error) =>
        count < 1 && error instanceof ApiError && error.status === 0,
    },
  },
});

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultErrorComponent: RouteError,
  defaultViewTransition: true,
  scrollRestoration: true,
});
router.subscribe("onBeforeLoad", ({ pathChanged }) => {
  if (pathChanged) resetView();
});

startShortcuts(router);
countTools(router);

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
