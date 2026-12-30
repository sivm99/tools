import { useSyncExternalStore } from "react";

function subscribe(changed: () => void) {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
  };
}

/** False without a connection. Tools with `local: true` in the catalog work anyway. */
export const useOnline = () =>
  useSyncExternalStore(subscribe, () => navigator.onLine);
