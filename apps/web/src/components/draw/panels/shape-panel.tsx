import { hasInside, type Shape } from "$/lib/draw";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  Move,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { canType } from "../canvas/can-type";
import { shapeName } from "../canvas/names";
import { copyAll, putInOrder, removeAll, setStyle } from "../store/arrange";
import { editShape } from "../store/edit";
import { useDraw } from "../store/state";
import { SizeInput, TextArea } from "./fields";
import { Panel } from "./panel";
import { ColorField, LookFields } from "./style-fields";

/** For one shape, or for many things picked together. */
export function ShapePanel({
  shapes,
  ids,
}: {
  shapes: readonly Shape[];
  /** With the blocks among them. */
  ids: readonly string[];
}) {
  const viewing = useDraw((s) => s.viewing);
  const one = ids.length === 1 ? shapes[0] : undefined;
  return (
    <Panel title={one ? shapeName(one) : `${ids.length} things`}>
      {viewing ? (
        <p className="wrap-anywhere whitespace-pre-line select-text">
          {one?.text || "Nothing is written on this one."}
        </p>
      ) : (
        <Fields one={one} shapes={shapes} ids={ids} />
      )}
    </Panel>
  );
}

function Fields({
  one,
  shapes,
  ids,
}: {
  one: Shape | undefined;
  shapes: readonly Shape[];
  ids: readonly string[];
}) {
  const style = useDraw((s) => s.style);
  // words have no fill or line of their own, so a shape that has them speaks for the rest
  const lined = shapes.find((s) => s.kind !== "text") ?? style;
  const shown = {
    ...(shapes[0] ?? style),
    fill: lined.fill,
    line: lined.line,
  };
  return (
    <>
      {one && canType(one) && (
        <TextArea
          label="Words"
          help="words"
          maxLength={300}
          value={one.text}
          onChange={(text) => editShape(one.id, { text }, "text")}
        />
      )}
      <ColorField
        value={shown.color}
        onChange={(color) => color && void setStyle({ color })}
      />
      <LookFields kinds={shapes.map((s) => s.kind)} value={shown} />
      {one && hasInside(one.kind) && (
        <div className="grid grid-cols-2 gap-2">
          <SizeInput
            label="Width"
            help="box"
            value={one.w}
            onChange={(w) => editShape(one.id, { w })}
          />
          <SizeInput
            label="Height"
            help="box"
            value={one.h}
            onChange={(h) => editShape(one.id, { h })}
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {shapes.length > 0 && (
          <>
            <Button className="px-2" onClick={() => putInOrder(ids, "front")}>
              <ArrowUpToLine /> To front
            </Button>
            <Button className="px-2" onClick={() => putInOrder(ids, "back")}>
              <ArrowDownToLine /> To back
            </Button>
          </>
        )}
        {one && (
          <Button
            className="px-2"
            onClick={() => useDraw.setState({ moving: one.id, details: null })}
          >
            <Move /> Move
          </Button>
        )}
        <Button className="px-2" onClick={() => copyAll(ids)}>
          <Copy /> Duplicate
        </Button>
        <Button className="px-2 text-danger" onClick={() => removeAll(ids)}>
          <Trash2 /> Remove
        </Button>
      </div>
    </>
  );
}
