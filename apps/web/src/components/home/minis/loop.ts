type Draw = (seconds: number) => void;
type Scene = { draw: Draw; still: number; born: number };

const scenes = new Map<Element, Scene>();
const visible = new Set<Element>();
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0;

const clock = ({ still, born }: Scene, now = performance.now()) =>
  calm.matches ? still : still + Math.max(0, now - born) / 1000;

function wake() {
  if (visible.size && !calm.matches) frame ||= requestAnimationFrame(tick);
}
function tick(now: number) {
  frame = 0;
  for (const element of visible) {
    const scene = scenes.get(element);
    scene?.draw(clock(scene, now));
  }
  wake();
}

/** Every scene once, now or at a chosen second: after a theme change, and to look at a moment. */
export function redraw(seconds?: number) {
  for (const scene of scenes.values()) scene.draw(seconds ?? clock(scene));
}

const watcher = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    wake();
  },
  { rootMargin: "40px" },
);
new MutationObserver(() => redraw()).observe(document.documentElement, {
  attributeFilter: ["data-theme"],
});
calm.addEventListener("change", () => {
  redraw();
  wake();
});

/**
 * Runs `draw`, a pure function of time, while `element` is on screen. `still` is its best-looking
 * second: where it starts, and all that people who asked for less motion see.
 */
export function play(element: Element, still: number, draw: Draw) {
  const scene = { draw, still, born: performance.now() };
  scenes.set(element, scene);
  draw(still);
  watcher.observe(element);
  return () => {
    watcher.unobserve(element);
    visible.delete(element);
    scenes.delete(element);
  };
}

export type Ink = Record<
  "accent" | "accentInk" | "fg" | "muted" | "surface" | "line",
  string
>;

function readInk(element: Element): Ink {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    accent: token("--accent"),
    accentInk: token("--accent-ink"),
    fg: token("--fg"),
    muted: token("--muted"),
    surface: token("--surface"),
    line: token("--line"),
  };
}

/** A canvas drawn in its own units whatever its size on screen, with the theme's colours. */
export const sketch =
  (
    width: number,
    height: number,
    still: number,
    draw: (context: CanvasRenderingContext2D, t: number, ink: Ink) => void,
  ) =>
  (canvas: HTMLCanvasElement | null) => {
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let ink = readInk(canvas);
    let theme = document.documentElement.dataset.theme;
    let last = still;
    const paint = (t: number) => {
      last = t;
      if (theme !== document.documentElement.dataset.theme) {
        theme = document.documentElement.dataset.theme;
        ink = readInk(canvas);
      }
      context.setTransform(
        canvas.width / width,
        0,
        0,
        canvas.height / height,
        0,
        0,
      );
      context.clearRect(0, 0, width, height);
      draw(context, t, ink);
    };
    const fit = () => {
      const scale =
        (canvas.clientWidth * Math.min(3, window.devicePixelRatio)) / width;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    };
    fit();
    const sizer = new ResizeObserver(() => {
      fit();
      paint(last);
    });
    sizer.observe(canvas);
    const stop = play(canvas, still, paint);
    return () => {
      stop();
      sizer.disconnect();
    };
  };

/** Puts text in the frame's tag, only when it changed. */
export function say(element: Element | null | undefined, text: string) {
  const tag = element?.closest("[data-mini]")?.querySelector("[data-readout]");
  if (tag && tag.textContent !== text) tag.textContent = text;
}
