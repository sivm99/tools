import {
  BLOCK,
  type Block,
  blockHeight,
  type BlockSpot,
  layoutDrawing,
  linkBlock,
} from "$/lib/draw";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { useDraw } from "../store/state";
import { Card } from "./card";
import { useGlide } from "./glide";
import { onPulls, pullOf } from "./guests-hand";
import { GRIP, NONE, type Under, useHand } from "./hand";
import { useRings } from "./rings";
import { branchNow, spotsOf, treeLook } from "./spots";

/** The empty place the held piece would go to. */
function slotFor(
  blocks: Block[],
  held: Block,
  { id, side }: Under,
): BlockSpot | null {
  const isNew = !blocks.some((b) => b.id === held.id);
  const after = layoutDrawing(
    isNew
      ? [...blocks, { ...held, parent: id, side }]
      : linkBlock(blocks, held.id, id, side),
  );
  const was = spotsOf(blocks).get(id);
  const up = after.get(id);
  const to = after.get(held.id);
  if (!was || !up || !to) return null;
  return { x: was.x + to.x - up.x, y: was.y + to.y - up.y, h: to.h };
}

/** Every block with the line to the one above it. Moving the camera or a pointer renders none of this. */
export function Blocks() {
  const layer = useRef<HTMLDivElement>(null);
  const blocks = useDraw((s) => s.file.drawing.blocks);
  const selected = useDraw((s) => s.selected);
  const picked = useDraw((s) => s.picked);
  const editing = useDraw((s) => s.editing);
  const moving = useDraw((s) => s.moving);
  const carried = useHand((s) => s.carry?.block);
  const dragId = useHand((s) => s.drag?.id);
  const over = useHand((s) => s.over);
  const erased = useHand((s) => s.erased);
  const grabbed = useHand((s) => s.grabbed);
  const rings = useRings();
  const spots = spotsOf(blocks);

  const held = carried ?? blocks.find((b) => b.id === dragId);
  const heldId = held?.id;
  const liftedId = dragId ?? moving;
  const lifted =
    liftedId && spots.has(liftedId) ? branchNow(blocks, liftedId) : NONE;

  const shown = useMemo(() => {
    const hung = over && { parent: over.id, side: over.side };
    if (carried) return [...blocks, { ...carried, ...hung }];
    if (!dragId || !hung) return blocks;
    return blocks.map((b) => (b.id === dragId ? { ...b, ...hung } : b));
  }, [blocks, carried, dragId, over]);

  const at = useCallback(
    (b: Block): BlockSpot => {
      const { carry, drag } = useHand.getState();
      const s = spots.get(b.id);
      if (!s) {
        const { x, y } = carry?.at ?? { x: 0, y: 0 };
        return { x, y: y - GRIP, h: blockHeight(b) };
      }
      const pull =
        drag && branchNow(blocks, drag.id).has(b.id)
          ? { x: drag.dx, y: drag.dy }
          : pullOf(b.id);
      return pull.x === 0 && pull.y === 0
        ? s
        : { ...s, x: s.x + pull.x, y: s.y + pull.y };
    },
    [blocks, spots],
  );
  const look = useCallback((b: Block) => treeLook(shown, b.id), [shown]);
  const inHand = useMemo(
    () => (heldId ? new Set([heldId]) : grabbed),
    [heldId, grabbed],
  );
  const glide = useGlide(layer, { blocks: shown, at, look, held: inHand });
  useEffect(() => {
    const wake = () => glide.current?.wake();
    const stopHand = useHand.subscribe(wake);
    const stopPulls = onPulls(wake);
    return () => {
      stopHand();
      stopPulls();
    };
  }, [glide]);

  const slot = held && over ? slotFor(blocks, held, over) : null;
  return (
    <div ref={layer} className="contents">
      <svg
        aria-hidden
        className="absolute overflow-visible"
        height={1}
        width={1}
      >
        {slot && (
          <rect
            className="fill-accent/10 stroke-accent [stroke-dasharray:6_6]"
            height={slot.h}
            width={BLOCK.width}
            rx={14}
            strokeWidth={2}
            x={slot.x - BLOCK.width / 2}
            y={slot.y}
          />
        )}
        {shown.map(
          (b) =>
            b.parent !== null && (
              <path
                key={`${b.id} ${b.parent}`}
                data-line={b.id}
                className={b.id === heldId && over ? "branch-live" : "branch"}
              />
            ),
        )}
      </svg>
      {shown.map((b) => (
        <Card
          key={b.id}
          block={b}
          marked={
            b.id === selected || picked.includes(b.id) || over?.id === b.id
          }
          editing={b.id === editing}
          lifted={b.id === heldId || lifted.has(b.id)}
          faded={erased.has(b.id)}
          ring={rings[b.id]}
        />
      ))}
    </div>
  );
}
