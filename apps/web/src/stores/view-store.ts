import { createStore } from "zustand/vanilla";

export type View = { x: number; y: number; zoom: number };
const HOME: View = { x: 0, y: 0, zoom: 1 };

/** Pan and zoom of the stage. The dot grid follows it, so both feel like one sheet. */
export const viewStore = createStore<View>()(() => HOME);

export const resetView = () => viewStore.setState(HOME);

export function zoomAt(factor: number, x: number, y: number) {
  viewStore.setState((v) => {
    const zoom = Math.min(8, Math.max(0.2, v.zoom * factor));
    const k = zoom / v.zoom;
    return { zoom, x: x - (x - v.x) * k, y: y - (y - v.y) * k };
  });
}
export const panBy = (dx: number, dy: number) =>
  viewStore.setState((v) => ({ x: v.x + dx, y: v.y + dy }));
