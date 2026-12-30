import { useRouterState } from "@tanstack/react-router";

type LocationState = { pageKey?: string; __TSR_key?: string };

/**
 * Changes when someone navigates, stays the same when a form writes its own settings to the URL.
 * The shell uses it as the page's `key`: links and back/forward load their settings, typing doesn't remount.
 */
export const usePageKey = () =>
  useRouterState({
    select: ({ location }) => {
      const { pageKey, __TSR_key } = location.state as LocationState;
      return pageKey ?? __TSR_key ?? "first";
    },
  });
