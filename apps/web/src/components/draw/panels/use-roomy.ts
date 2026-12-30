import { useSyncExternalStore } from "react";

const roomy = matchMedia("(min-width: 768px) and (min-height: 500px)");
const watch = (done: () => void) => {
  roomy.addEventListener("change", done);
  return () => roomy.removeEventListener("change", done);
};
/** Room for panels beside the drawing. */
export const useRoomy = () => useSyncExternalStore(watch, () => roomy.matches);
