import { useEffect, useState } from "react";

/** Plain data once it has stopped changing for `ms`. Compared by content, so inline objects are fine. */
export function useDebounced<T>(value: T, ms: number): T {
  const now = JSON.stringify(value);
  const [settled, setSettled] = useState(now);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(now), ms);
    return () => clearTimeout(timer);
  }, [now, ms]);
  return JSON.parse(settled) as T;
}
