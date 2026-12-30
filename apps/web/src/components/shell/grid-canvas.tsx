import { viewStore } from "@/stores/view-store";

const GAP = 26;
const REACH = 170;

/** The sheet everything lies on: a dot grid that moves with the stage and wakes up near the pointer. */
function start(canvas: HTMLCanvasElement | null) {
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: -999, y: -999, heat: 0, target: 0 };
  let frame = 0;
  let colors = { dot: "", accent: "" };

  const readColors = () => {
    const style = getComputedStyle(document.documentElement);
    const section = document.querySelector("[data-section]");
    colors = {
      dot: style.getPropertyValue("--fg"),
      accent: getComputedStyle(
        section ?? document.documentElement,
      ).getPropertyValue("--accent"),
    };
  };

  const draw = () => {
    frame = 0;
    const { x: px, y: py, zoom } = viewStore.getState();
    const ratio = Math.min(2, window.devicePixelRatio);
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (canvas.width !== width * ratio || canvas.height !== height * ratio) {
      canvas.width = width * ratio;
      canvas.height = height * ratio;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    pointer.heat += (pointer.target - pointer.heat) * 0.14;
    let gap = GAP * zoom;
    while (gap < 16) gap *= 2;
    while (gap > 52) gap /= 2;
    const left = ((px % gap) + gap) % gap;
    const top = ((py % gap) + gap) % gap;

    context.fillStyle = colors.dot;
    context.globalAlpha = 0.2;
    context.beginPath();
    const near: [number, number, number][] = [];
    for (let x = left; x < width; x += gap)
      for (let y = top; y < height; y += gap) {
        const distance = Math.hypot(x - pointer.x, y - pointer.y);
        if (distance < REACH && pointer.heat > 0.02)
          near.push([x, y, (1 - distance / REACH) * pointer.heat]);
        else context.rect(x - 0.75, y - 0.75, 1.5, 1.5);
      }
    context.fill();

    context.fillStyle = colors.accent;
    for (const [x, y, k] of near) {
      const angle = Math.atan2(y - pointer.y, x - pointer.x);
      const push = Math.sin(k * Math.PI) * 7;
      const size = 1.5 + k * 2.2;
      context.globalAlpha = 0.2 + k * 0.6;
      context.fillRect(
        x + Math.cos(angle) * push - size / 2,
        y + Math.sin(angle) * push - size / 2,
        size,
        size,
      );
    }
    if (Math.abs(pointer.target - pointer.heat) > 0.01) schedule();
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(draw);
  };
  const repaint = () => {
    readColors();
    schedule();
  };

  const stop = new AbortController();
  const { signal } = stop;
  window.addEventListener("resize", schedule, { signal });
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch" || still.matches) return;
      Object.assign(pointer, { x: e.clientX, y: e.clientY, target: 1 });
      schedule();
    },
    { passive: true, signal },
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      pointer.target = 0;
      schedule();
    },
    { signal },
  );
  const unsubscribe = viewStore.subscribe(schedule);
  const observer = new MutationObserver(repaint);
  observer.observe(document.documentElement, {
    attributes: true,
    subtree: true,
    attributeFilter: ["data-theme", "data-section"],
  });
  repaint();

  return () => {
    stop.abort();
    unsubscribe();
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

export const GridCanvas = () => (
  <canvas
    ref={start}
    aria-hidden
    className="pointer-events-none fixed inset-0 -z-10 size-full"
  />
);
