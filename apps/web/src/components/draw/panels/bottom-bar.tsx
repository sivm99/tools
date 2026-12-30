import { blockTitle } from "$/lib/draw";
import {
  Copy,
  Move,
  PencilLine,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";

import { shapeName } from "../canvas/names";
import { styledBy } from "../canvas/tools";
import { copyAll, removeAll, setStyle } from "../store/arrange";
import { pickedIds, useDraw } from "../store/state";
import { Popover } from "./popover";
import { LookFields, Swatches } from "./style-fields";
import { Toolbar } from "./toolbar";
import { ZoomBar } from "./zoom-bar";

const BAR = "panel pointer-events-auto flex max-w-full items-center p-1";

/** The second half of Move, for hands that can't drag. */
function MovingBar({ id }: { id: string }) {
  const isBlock = useDraw((s) =>
    s.file.drawing.blocks.some((b) => b.id === id),
  );
  return (
    <div className={BAR}>
      <span className="px-3 text-sm font-medium">
        {isBlock
          ? "Tap a block to hang it there, or an empty place"
          : "Tap the new place"}
      </span>
      <button
        type="button"
        aria-label="Cancel"
        className="draw-tool"
        onClick={() => useDraw.setState({ moving: null })}
      >
        <X />
      </button>
    </div>
  );
}

/** What can be done with the selected thing, on a screen without room for its panel. */
function PickedBar() {
  const { blocks, shapes } = useDraw((s) => s.file.drawing);
  const selected = useDraw((s) => s.selected);
  const picked = useDraw((s) => s.picked);
  const viewing = useDraw((s) => s.viewing);
  const ids = pickedIds({ selected, picked });
  if (ids.length === 0) return null;
  const block = blocks.find((b) => b.id === selected);
  const shape = shapes.find((s) => s.id === selected);
  const name = block
    ? blockTitle(block)
    : shape
      ? shapeName(shape)
      : `${ids.length} things`;
  return (
    <div className={BAR}>
      <span className="min-w-0 flex-1 truncate px-3 text-sm font-medium">
        {name}
      </span>
      <button
        type="button"
        aria-label={viewing ? "Details" : "Edit"}
        className="draw-tool text-accent"
        onClick={() => useDraw.setState({ details: selected ?? "many" })}
      >
        <PencilLine />
      </button>
      {!viewing && (
        <>
          {selected && (
            <button
              type="button"
              aria-label="Move"
              className="draw-tool"
              onClick={() => useDraw.setState({ moving: selected })}
            >
              <Move />
            </button>
          )}
          <button
            type="button"
            aria-label="Duplicate"
            className="draw-tool"
            onClick={() => copyAll(ids)}
          >
            <Copy />
          </button>
          <button
            type="button"
            aria-label="Remove"
            className="draw-tool"
            onClick={() => removeAll(ids)}
          >
            <Trash2 />
          </button>
        </>
      )}
    </div>
  );
}

/** How the next line or shape will look. */
function StyleBar() {
  const tool = useDraw((s) => s.tool);
  const style = useDraw((s) => s.style);
  const kind = styledBy(tool);
  if (!kind) return null;
  return (
    <div className={BAR}>
      <Swatches
        value={style.color}
        onChange={(color) => color && void setStyle({ color })}
        className="draw-scroll flex min-w-0 flex-1 overflow-x-auto"
      />
      <Popover
        label="Line and size"
        trigger={<SlidersHorizontal />}
        boxClass="w-72 p-4"
      >
        <div className="grid gap-4">
          <LookFields kinds={[kind]} value={style} />
        </div>
      </Popover>
    </div>
  );
}

export function BottomBar({ roomy }: { roomy: boolean }) {
  const viewing = useDraw((s) => s.viewing);
  const moving = useDraw((s) => s.moving);
  if (roomy)
    return (
      <div data-float="bottom" className="draw-foot pointer-events-none!">
        {moving && (
          <div className="draw-foot-top">
            <MovingBar id={moving} />
          </div>
        )}
        {!viewing && (
          <div className="draw-foot-tools">
            <Toolbar roomy />
          </div>
        )}
        <div className="draw-foot-zoom">
          <ZoomBar roomy />
        </div>
      </div>
    );
  return (
    <div
      data-float="bottom"
      className="pointer-events-none! absolute inset-x-0 bottom-0 flex flex-col items-center gap-2"
    >
      {moving ? (
        <MovingBar id={moving} />
      ) : (
        <>
          <PickedBar />
          <StyleBar />
        </>
      )}
      {!viewing && <Toolbar roomy={false} />}
    </div>
  );
}
