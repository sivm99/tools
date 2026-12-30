import {
  type Drawing,
  type FromBrowser,
  repairDrawing,
  zFromBrowser,
  zLooseDrawing,
} from "$/lib/draw";

/** What a browser sent; without a `message` when it isn't one this server knows */
export function read(raw: string): { message?: FromBrowser; type?: unknown } {
  try {
    const value = JSON.parse(raw) as { type?: unknown } | null;
    return { message: zFromBrowser.safeParse(value).data, type: value?.type };
  } catch {
    // not JSON, or nested too deep to check
    return {};
  }
}

/** A changed drawing the way it may be kept; null when the change has to be refused */
export function settle(changed: Drawing) {
  const { data } = zLooseDrawing.safeParse(changed);
  return data ? repairDrawing(data) : null;
}
