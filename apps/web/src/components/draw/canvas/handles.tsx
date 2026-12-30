import {
  BLOCK,
  type Block,
  type BlockSpot,
  canHold,
  hasInside,
  type Shape,
  type Side,
} from "$/lib/draw";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

import { add } from "../store/add";
import { useDraw } from "../store/state";
import { useHand } from "./hand";
import type { Grip } from "./resize";
import { spotsOf, treeLook } from "./spots";

const CURSORS: Record<Grip, string> = {
  nw: "cursor-nwse-resize",
  se: "cursor-nwse-resize",
  ne: "cursor-nesw-resize",
  sw: "cursor-nesw-resize",
  start: "cursor-move",
  end: "cursor-move",
};

function gripsOf(s: Shape): [Grip, number, number][] {
  const right = s.x + s.w;
  const bottom = s.y + s.h;
  if (hasInside(s.kind))
    return [
      ["nw", s.x, s.y],
      ["ne", right, s.y],
      ["sw", s.x, bottom],
      ["se", right, bottom],
    ];
  if (s.kind !== "arrow" && s.kind !== "line") return [];
  return [
    ["start", s.x, s.y],
    ["end", right, bottom],
  ];
}

const Grips = ({ shape }: { shape: Shape }) =>
  gripsOf(shape).map(([grip, x, y]) => (
    <span
      key={grip}
      aria-hidden
      data-grip={grip}
      className={cn(
        "absolute top-0 left-0 -mt-[7px] -ml-[7px] size-3.5 rounded-[4px] border-2 border-accent bg-surface after:absolute after:-inset-2.5 pointer-coarse:after:-inset-4",
        CURSORS[grip],
      )}
      style={{
        transform: `translate(${x}px, ${y}px) scale(var(--grow, 1))`,
      }}
    />
  ));

const NAMES: Record<Side, string> = {
  left: "Add on the left",
  below: "Add below",
  right: "Add on the right",
};
type Spot = [side: Side, x: number, y: number, dx: number, dy: number];

/** Where the plus buttons of a block stand: on the sides its tree grows to. */
function places(blocks: Block[], b: Block, s: BlockSpot): Spot[] {
  const half = BLOCK.width / 2;
  const middle = s.y + s.h / 2;
  const left: Spot = ["left", s.x - half, middle, -26, 0];
  const right: Spot = ["right", s.x + half, middle, 26, 0];
  if (treeLook(blocks, b.id).flow === "down")
    return [left, ["below", s.x, s.y + s.h, 0, 26], right];
  if (b.parent === null) return [left, right];
  const up = spotsOf(blocks).get(b.parent);
  return up && up.x > s.x ? [left] : [right];
}

function AddButtons({ block }: { block: Block }) {
  const blocks = useDraw((s) => s.file.drawing.blocks);
  const spot = spotsOf(blocks).get(block.id);
  if (!spot || !canHold(block)) return null;
  return places(blocks, block, spot).map(([side, x, y, dx, dy]) => (
    <button
      key={side}
      type="button"
      data-add
      aria-label={NAMES[side]}
      title={NAMES[side]}
      onClick={() => add(block.kind, block.id, side)}
      className="absolute top-0 left-0 -mt-3.5 -ml-3.5 grid size-7 place-items-center rounded-full bg-accent text-accent-ink shadow-lg after:absolute after:-inset-2 hover:brightness-110"
      style={{
        transform: `translate(${x}px, ${y}px) scale(var(--grow, 1)) translate(${dx}px, ${dy}px)`,
      }}
    >
      <Plus className="size-4" strokeWidth={2.75} aria-hidden />
    </button>
  ));
}

/** What the one selected thing can be pulled or grown by. */
export function Handles() {
  const { blocks, shapes } = useDraw((s) => s.file.drawing);
  const selected = useDraw((s) => s.selected);
  const idle = useDraw(
    (s) => !s.viewing && s.moving === null && s.tool === "select",
  );
  const holding = useHand((s) => s.drag !== null || s.carry !== null);
  if (!selected || !idle || holding) return null;
  const shape = shapes.find((s) => s.id === selected);
  if (shape) return <Grips shape={shape} />;
  const block = blocks.find((b) => b.id === selected);
  return block && <AddButtons block={block} />;
}
