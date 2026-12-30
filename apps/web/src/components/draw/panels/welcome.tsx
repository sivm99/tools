import { Hand, MousePointer2 } from "lucide-react";

import { useHand } from "../canvas/hand";
import { useDraw } from "../store/state";
import { Templates } from "./template-list";

/** An empty page says what can be done with it, and gets out of the way of the first line. */
export function Welcome() {
  const isEmpty = useDraw(
    ({ file: { drawing }, viewing }) =>
      !viewing && drawing.blocks.length + drawing.shapes.length === 0,
  );
  const isIdle = useDraw((s) => s.tool === "select");
  const isBusy = useHand((s) => s.draft !== null || s.carry !== null);
  if (!isEmpty || !isIdle || isBusy) return null;
  return (
    <div className="pointer-events-none! absolute inset-0 grid place-items-center pt-14 pb-14">
      <div className="rise w-full max-w-2xl text-center">
        <h2 className="font-display text-[clamp(1.7rem,1.2rem+2.4vw,2.9rem)] leading-tight font-semibold tracking-tight">
          A page without edges
        </h2>
        <p className="mx-auto mt-2 max-w-md text-muted">
          Pick a pen or a shape below and draw anywhere, or start from a tree
          and change the words.
        </p>
        <Templates className="pointer-events-auto mx-auto mt-5 max-w-sm gap-2.5 md:mt-8 md:max-w-none md:grid-cols-4" />
        <p className="draw-desktop mt-6 items-center justify-center gap-5 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <Hand className="size-4" aria-hidden /> Drag to move the page
          </span>
          <span className="flex items-center gap-1.5">
            <MousePointer2 className="size-4" aria-hidden /> Double-click to
            write
          </span>
        </p>
      </div>
    </div>
  );
}
