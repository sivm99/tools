import { useMemo } from "react";

import { useLive } from "../live/people";
import { useDraw } from "../store/state";
import { useHand } from "./hand";
import { useRings } from "./rings";
import { ShapeView } from "./shape-view";
import { inLayers } from "./tools";

/** The shapes behind the blocks, or the lines and words in front of them. */
export function Shapes({ where }: { where: "behind" | "front" }) {
  const shapes = useDraw((s) => s.file.drawing.shapes);
  const selected = useDraw((s) => s.selected);
  const picked = useDraw((s) => s.picked);
  const editing = useDraw((s) => s.editing);
  const erased = useHand((s) => s.erased);
  const grabbed = useHand((s) => s.grabbed);
  const live = useLive((s) => s.status === "on" && s.people.length > 0);
  const rings = useRings();
  const mine = useMemo(() => inLayers({ shapes })[where], [shapes, where]);
  return mine.map((s) => (
    <ShapeView
      key={s.id}
      shape={s}
      editing={editing === s.id}
      faded={erased.has(s.id)}
      gliding={live && !grabbed.has(s.id)}
      marked={selected === s.id || picked.includes(s.id)}
      ring={rings[s.id]}
    />
  ));
}

/** The shape still being drawn. */
export function Draft() {
  const shape = useHand((s) => s.draft?.shape);
  return shape && <ShapeView shape={shape} draft />;
}

/** The area being picked. */
export function PickArea() {
  const area = useHand((s) => s.area);
  if (!area) return null;
  const { a, b } = area;
  return (
    <div
      className="absolute top-0 left-0 border border-accent bg-accent/10"
      style={{
        width: Math.abs(a.x - b.x),
        height: Math.abs(a.y - b.y),
        borderWidth: "calc(1.5px * var(--grow, 1))",
        transform: `translate(${Math.min(a.x, b.x)}px, ${Math.min(a.y, b.y)}px)`,
      }}
    />
  );
}
