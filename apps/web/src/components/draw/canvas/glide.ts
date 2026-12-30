import { BLOCK, type Block, type BlockSpot, type TreeLook } from "$/lib/draw";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

import { type Body as Drawn, connector } from "../look/connector";

/** Where a block is drawn right now, on its way to where it belongs. */
type Body = Drawn & {
  vx: number;
  vy: number;
  vs: number;
  /** Milliseconds until it starts growing out of the block above. */
  wait: number;
  moved: boolean;
};
type Goal = {
  blocks: readonly Block[];
  at: (b: Block) => BlockSpot;
  look: (b: Block) => TreeLook;
  /** In the hand: these don't lag behind it. */
  held: ReadonlySet<string>;
};

/** A spring that goes a little too far and comes back. */
const PULL = 190;
const DRAG = 21;
const STEP = 1 / 120;
const still = matchMedia("(prefers-reduced-motion: reduce)");

/**
 * Moves the blocks and their lines together, straight in the page: a new block
 * grows out of the one above it, and the rest make room. Inside `layer`, blocks
 * are `data-block` and lines `data-line`. Gives back how to say that `at` has changed.
 */
export function useGlide(
  layer: RefObject<HTMLElement | null>,
  { blocks, at, look, held }: Goal,
) {
  const run = useRef<ReturnType<typeof makeGlide>>(null);
  // moving the camera leaves all of this alone
  useLayoutEffect(() => {
    run.current ??= makeGlide(layer.current!);
    run.current.aim({ blocks, at, look, held });
  }, [layer, blocks, at, look, held]);
  useEffect(
    () => () => {
      run.current?.stop();
      run.current = null;
    },
    [],
  );
  return run;
}

function spring(body: Body, to: BlockSpot, seconds: number) {
  for (let left = seconds; left > 0; left -= STEP) {
    const dt = Math.min(STEP, left);
    body.vx += ((to.x - body.x) * PULL - body.vx * DRAG) * dt;
    body.vy += ((to.y - body.y) * PULL - body.vy * DRAG) * dt;
    body.vs += ((1 - body.size) * PULL - body.vs * DRAG) * dt;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.size += body.vs * dt;
  }
}
const isThere = (body: Body, to: BlockSpot) =>
  Math.abs(to.x - body.x) + Math.abs(to.y - body.y) <= 0.2 &&
  Math.abs(1 - body.size) <= 0.002 &&
  Math.abs(body.vx) + Math.abs(body.vy) <= 2 &&
  Math.abs(body.vs) <= 0.02;

function makeGlide(layer: HTMLElement) {
  const bodies = new Map<string, Body>();
  let goal: Goal;
  let frame = 0;
  let last = 0;
  let parts: { block: Block; card?: HTMLElement; line?: Element }[] = [];

  const paint = (all: boolean) => {
    for (const { block, card, line } of parts) {
      const body = bodies.get(block.id)!;
      const up = block.parent === null ? undefined : bodies.get(block.parent);
      if (!all && !body.moved && !up?.moved) continue;
      const shown = body.wait > 0 ? 0 : Math.min(1, body.size * 1.6);
      if (card) {
        card.style.transform = `translate(${body.x - BLOCK.width / 2}px, ${body.y}px) scale(${body.size})`;
        card.style.opacity = shown === 1 ? "" : String(shown);
      }
      if (!up || !line) continue;
      line.setAttribute("d", connector(up, body, goal.look(block)));
      line.setAttribute("opacity", String(shown));
    }
  };

  const tick = (now: number) => {
    const ms = Math.max(0, Math.min(48, now - last));
    last = now;
    let busy = false;
    for (const { block } of parts) {
      const body = bodies.get(block.id)!;
      const to = goal.at(block);
      const up = block.parent === null ? undefined : bodies.get(block.parent);
      body.moved = false;
      if (still.matches) {
        const stop = { size: 1, wait: 0, vx: 0, vy: 0, vs: 0, moved: true };
        Object.assign(body, to, stop);
        continue;
      }
      if (body.wait > 0) {
        busy = true;
        body.wait -= ms;
        if (body.wait > 0) continue;
        if (up) Object.assign(body, { x: up.x, y: up.y + up.h * up.size });
      }
      if (goal.held.has(block.id)) {
        body.moved = body.x !== to.x || body.y !== to.y;
        Object.assign(body, { x: to.x, y: to.y, vx: 0, vy: 0 });
      }
      if (isThere(body, to)) {
        body.moved ||= body.x !== to.x || body.y !== to.y || body.size !== 1;
        const stop = { size: 1, vx: 0, vy: 0, vs: 0 };
        Object.assign(body, { x: to.x, y: to.y }, stop);
        continue;
      }
      spring(body, to, ms / 1000);
      body.moved = true;
      busy = true;
    }
    paint(false);
    frame = busy ? requestAnimationFrame(tick) : 0;
  };

  const find = (name: string) =>
    new Map(
      [...layer.querySelectorAll<HTMLElement>(`[data-${name}]`)].map((el) => [
        el.dataset[name]!,
        el,
      ]),
    );
  const wake = () => {
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  return {
    aim(next: Goal) {
      goal = next;
      const cards = find("block");
      const lines = find("line");
      parts = goal.blocks.map((block) => ({
        block,
        card: cards.get(block.id),
        line: lines.get(block.id),
      }));
      const known = new Map(goal.blocks.map((b) => [b.id, b]));
      for (const id of bodies.keys()) if (!known.has(id)) bodies.delete(id);
      // a tree that is all new grows level by level
      const fresh = goal.blocks.filter((b) => !bodies.has(b.id));
      const isNew = new Set(fresh.map((b) => b.id));
      for (const b of fresh) {
        let level = 0;
        let up = b.parent;
        while (up !== null && isNew.has(up)) {
          level++;
          up = known.get(up)!.parent;
        }
        bodies.set(b.id, {
          ...goal.at(b),
          size: document.hidden ? 1 : 0,
          vx: 0,
          vy: 0,
          vs: 0,
          wait: document.hidden ? 0 : 1 + Math.min(700, level * 90),
          moved: true,
        });
      }
      for (const b of goal.blocks) bodies.get(b.id)!.h = goal.at(b).h;
      paint(true);
      wake();
    },
    wake,
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
