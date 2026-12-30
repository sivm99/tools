import { type BlockKind, newBlock } from "$/lib/draw";
import {
  LayoutTemplate,
  type LucideIcon,
  Network,
  RectangleHorizontal,
  Shapes,
  StickyNote,
  UserRound,
} from "lucide-react";

import { Help } from "@/components/help/help";
import { cn } from "@/lib/utils";

import { toPage } from "../canvas/camera";
import { carryTo, GRIP, letGo, useHand } from "../canvas/hand";
import { onDragStart, track } from "../canvas/pointer";
import { type ToolItem, TOOLS } from "../canvas/tools";
import { addToSelected, insert } from "../store/add";
import { newId, setTool, useDraw } from "../store/state";
import { closeAround, Popover } from "./popover";
import { TemplateList } from "./template-list";

function ToolButton({
  item: { tool, label, key, icon: Icon },
}: {
  item: ToolItem;
}) {
  const isOn = useDraw((s) => s.tool === tool);
  const name = key ? `${label} (${key.toUpperCase()})` : label;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isOn}
      title={name}
      onClick={() => setTool(isOn ? "select" : tool)}
      className="draw-tool"
    >
      <Icon />
    </button>
  );
}

function ShapeMenu({ items }: { items: ToolItem[] }) {
  const tool = useDraw((s) => s.tool);
  const current = items.find((item) => item.tool === tool);
  const Icon = current?.icon ?? Shapes;
  return (
    <Popover
      label="Shapes"
      trigger={<Icon />}
      isOn={current !== undefined}
      boxClass="w-72"
    >
      <div className="grid grid-cols-2 gap-0.5">
        {items.map((item) => (
          <button
            key={item.tool}
            type="button"
            aria-pressed={tool === item.tool}
            className="draw-row"
            onClick={(e) => {
              closeAround(e.currentTarget);
              setTool(item.tool);
            }}
          >
            <item.icon />
            <span className="flex-1 truncate">{item.label}</span>
            {item.key && <kbd>{item.key.toUpperCase()}</kbd>}
          </button>
        ))}
      </div>
    </Popover>
  );
}

const PIECES: { kind: BlockKind; label: string; icon: LucideIcon }[] = [
  { kind: "block", label: "Block", icon: RectangleHorizontal },
  { kind: "person", label: "Person", icon: UserRound },
  { kind: "note", label: "Note", icon: StickyNote },
];

/** From the toolbar onto the page: it is already the block it will become. */
function pickUp(kind: BlockKind, pointerId: number, x: number, y: number) {
  const block = newBlock(newId(), kind);
  carryTo(block, toPage(x, y));
  let last = { x, y };
  track(
    pointerId,
    (toX, toY) => {
      last = { x: toX, y: toY };
      carryTo(block, toPage(toX, toY));
    },
    (dropped) => {
      const { over } = useHand.getState();
      letGo();
      // let go over the toolbar or the details: put back
      const isBack = document
        .elementsFromPoint(last.x, last.y)
        .some((el) => el.closest("[data-float]"));
      if (!dropped || isBack) return;
      const at = toPage(last.x, last.y);
      if (over) insert({ ...block, parent: over.id, side: over.side });
      else insert(block, at.x, at.y - GRIP);
    },
  );
}

const Pieces = () => (
  <>
    {PIECES.map(({ kind, label, icon: Icon }) => (
      <button
        key={kind}
        type="button"
        aria-label={`Add a ${label.toLowerCase()}`}
        title={`${label}: drag it onto the page, or press to add it`}
        onClick={() => addToSelected(kind)}
        onPointerDown={onDragStart((id, x, y) => pickUp(kind, id, x, y))}
        className="draw-tool cursor-grab touch-none grid-flow-col gap-1.5 text-[13px] font-medium xl:px-2.5"
      >
        <Icon />
        <span className="hidden xl:inline">{label}</span>
      </button>
    ))}
    <Help topic="/draw#add" label="Adding blocks" className="mx-1" />
  </>
);

const Line = () => <span className="mx-1 h-6 w-px shrink-0 bg-line" />;

const SHAPES: ToolItem[] = [
  TOOLS.box,
  TOOLS.oval,
  TOOLS.diamond,
  TOOLS.triangle,
  TOOLS.hexagon,
  TOOLS.star,
  TOOLS.line,
];

/** What a press or a drag on the page will do. */
export function Toolbar({ roomy }: { roomy: boolean }) {
  return (
    <div
      role="toolbar"
      aria-label="Drawing tools"
      className={cn(
        "panel pointer-events-auto flex items-center p-1",
        !roomy && "w-full justify-between",
      )}
    >
      <ToolButton item={TOOLS.select} />
      {roomy ? <RoomyTools /> : <CompactTools />}
    </div>
  );
}

const RoomyTools = () => (
  <>
    <Line />
    <ToolButton item={TOOLS.pen} />
    <ToolButton item={TOOLS.marker} />
    <ToolButton item={TOOLS.eraser} />
    <Line />
    <ShapeMenu items={SHAPES} />
    <ToolButton item={TOOLS.arrow} />
    <ToolButton item={TOOLS.text} />
    <ToolButton item={TOOLS.heading} />
    <ToolButton item={TOOLS.sticky} />
    <Help topic="/draw#tools" label="Drawing tools" className="mx-1" />
    <Line />
    <Pieces />
    <Popover
      label="Trees to start from"
      trigger={<LayoutTemplate />}
      boxClass="w-80"
    >
      <TemplateList />
    </Popover>
  </>
);

const CompactTools = () => (
  <>
    <ToolButton item={TOOLS.pen} />
    <ShapeMenu items={[...SHAPES, TOOLS.marker, TOOLS.heading]} />
    <ToolButton item={TOOLS.arrow} />
    <ToolButton item={TOOLS.text} />
    <ToolButton item={TOOLS.sticky} />
    <ToolButton item={TOOLS.eraser} />
    <Popover label="Blocks and trees" trigger={<Network />} boxClass="w-80">
      <p className="flex items-center gap-1.5 px-2 pt-1 pb-1.5 text-sm font-medium">
        Add a block <Help topic="/draw#add" label="Adding blocks" />
      </p>
      <div className="mb-2 grid grid-cols-3 gap-1.5">
        {PIECES.map(({ kind, label, icon: Icon }) => (
          <button
            key={kind}
            type="button"
            className="grid h-16 place-items-center content-center gap-1 rounded-control border text-sm font-medium active:bg-surface-2"
            onClick={(e) => {
              closeAround(e.currentTarget);
              addToSelected(kind);
            }}
          >
            <Icon className="size-5 text-accent" aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <TemplateList />
    </Popover>
  </>
);
