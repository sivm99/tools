import { copyText } from "./copy";
import { type Notation, type Rgb, write } from "./palette-math";
import { context } from "./picture";

const CELLS = 11;
const SIDE = 132;

/** A magnifier under the pointer. Letting go, or a click, copies the pixel in its middle. */
function attach(pixels: OffscreenCanvas, as: Notation) {
  return (area: HTMLElement | null) => {
    if (!area) return;
    const glass = area.querySelector<HTMLElement>("[data-glass]")!;
    const text = glass.querySelector("output")!;
    const ctx = glass.querySelector("canvas")!.getContext("2d")!;
    const source = context(pixels);
    const stop = new AbortController();
    const { signal } = stop;
    let colour = "";

    const look = (e: PointerEvent) => {
      const box = area.getBoundingClientRect();
      const inside = (at: number, size: number) =>
        Math.min(size - 1, Math.max(0, Math.floor(at * size)));
      const across = (e.clientX - box.left) / box.width;
      const down = (e.clientY - box.top) / box.height;
      const x = inside(across, pixels.width);
      const y = inside(down, pixels.height);
      const [r, g, b, alpha] = source.getImageData(x, y, 1, 1).data;
      colour = alpha ? write([r, g, b] as Rgb, as) : "";
      text.textContent = colour || "clear";
      glass.style.left = `${across * 100}%`;
      glass.style.top = `${down * 100}%`;
      glass.dataset.below = String(e.clientY - box.top < SIDE + 60);
      glass.hidden = false;
      const half = (CELLS - 1) / 2;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, SIDE, SIDE);
      ctx.drawImage(pixels, x - half, y - half, CELLS, CELLS, 0, 0, SIDE, SIDE);
      const cell = SIDE / CELLS;
      for (const [ink, grow] of [
        ["#000", 1],
        ["#fff", 0],
      ] as const) {
        ctx.strokeStyle = ink;
        ctx.strokeRect(
          half * cell - grow,
          half * cell - grow,
          cell + grow * 2,
          cell + grow * 2,
        );
      }
    };
    const hide = () => {
      glass.hidden = true;
    };
    area.addEventListener("pointerdown", look, { signal });
    area.addEventListener("pointermove", look, { signal });
    area.addEventListener("pointerleave", hide, { signal });
    area.addEventListener("pointercancel", hide, { signal });
    area.addEventListener(
      "pointerup",
      (e) => {
        if (e.pointerType === "touch") hide();
        if (colour) void copyText(colour, colour);
      },
      { signal },
    );
    return () => stop.abort();
  };
}

export const Loupe = ({
  pixels,
  as,
}: {
  pixels: OffscreenCanvas;
  as: Notation;
}) => (
  <div
    ref={attach(pixels, as)}
    data-grab
    className="absolute inset-0 cursor-crosshair touch-none"
  >
    <div
      hidden
      data-glass
      className="pointer-events-none absolute z-10 grid origin-[50%_100%] -translate-x-1/2 -translate-y-[calc(100%+18px)] justify-items-center gap-1.5 data-[below=true]:translate-y-[24px]"
    >
      <canvas
        width={SIDE}
        height={SIDE}
        className="size-[132px] rounded-full border-2 border-accent bg-surface shadow-panel"
      />
      <output className="rounded-md bg-accent px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-accent-ink" />
    </div>
  </div>
);
