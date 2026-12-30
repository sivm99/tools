import { flushSync } from "react-dom";

const tiles = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>("[data-id]"),
];

/** Runs `update`, then lets every tile glide from where it was. Tiles off screen just jump. */
export function flip(list: HTMLElement | null, update: () => void) {
  if (!list) return update();
  const before = new Map(
    tiles(list).map((tile) => [tile.dataset.id, tile.getBoundingClientRect()]),
  );
  flushSync(update);
  const after = tiles(list).map(
    (tile) => [tile, tile.getBoundingClientRect()] as const,
  );
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) return;
  for (const [tile, to] of after) {
    const from = before.get(tile.dataset.id);
    const isSeen = (box: DOMRect) =>
      box.bottom > 0 && box.top < window.innerHeight;
    if (!from) {
      tile.animate([{ opacity: 0, scale: 0.8 }, {}], {
        duration: 220,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
      continue;
    }
    const x = from.left - to.left;
    const y = from.top - to.top;
    if ((x || y) && (isSeen(from) || isSeen(to)))
      tile.animate([{ translate: `${x}px ${y}px` }, { translate: "0 0" }], {
        duration: 280,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
  }
}
