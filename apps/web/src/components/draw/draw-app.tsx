import { useEffect } from "react";

import { Button } from "@/components/ui/button";

import { DrawCanvas } from "./canvas/draw-canvas";
import { styledBy } from "./canvas/tools";
import { startDrawing } from "./live/start";
import { BlockPanel } from "./panels/block-panel";
import { BottomBar } from "./panels/bottom-bar";
import { Following } from "./panels/people";
import { ShapePanel } from "./panels/shape-panel";
import { ColorField, LookFields } from "./panels/style-fields";
import { TopBar } from "./panels/top-bar";
import { useRoomy } from "./panels/use-roomy";
import { Welcome } from "./panels/welcome";
import { LostButton, ZoomBar } from "./panels/zoom-bar";
import { setStyle } from "./store/arrange";
import { openFromAddress, startNew } from "./store/files";
import { pickedIds, useDraw } from "./store/state";

import "./draw.css";

/** /draw: shapes, trees and handwriting on an endless page, alone or together. */
export function DrawApp() {
  const status = useDraw((s) => s.status);
  const file = useDraw((s) => s.file.key);
  const roomy = useRoomy();
  useEffect(startDrawing, []);
  return (
    <div className="draw">
      {status === "ready" ? (
        <>
          <DrawCanvas key={file} />
          <Following />
          <div className="draw-ui">
            <Welcome />
            <LostButton />
            {!roomy && <ZoomBar roomy={false} />}
            <TopBar roomy={roomy} />
            <BottomBar roomy={roomy} />
            <Details roomy={roomy} />
          </div>
        </>
      ) : (
        <div className="fixed inset-0 grid place-items-center p-6 text-center">
          {status === "loading" ? (
            <p className="text-muted">Opening the drawing…</p>
          ) : (
            <NotOpened />
          )}
        </div>
      )}
    </div>
  );
}

const NotOpened = () => (
  <div>
    <h1 className="font-display text-2xl font-semibold">
      This drawing didn't open
    </h1>
    <p className="mt-2 mb-5 text-muted">
      Check that the whole link was copied, and that you're online.
    </p>
    <div className="flex justify-center gap-2">
      <Button onClick={() => void openFromAddress()}>Try again</Button>
      <Button look="primary" onClick={startNew}>
        Start a new one
      </Button>
    </div>
  </div>
);

/** What is known about the selected things, or how the next one will look. */
function Details({ roomy }: { roomy: boolean }) {
  const { blocks, shapes } = useDraw((s) => s.file.drawing);
  const selected = useDraw((s) => s.selected);
  const picked = useDraw((s) => s.picked);
  const moving = useDraw((s) => s.moving);
  const details = useDraw((s) => s.details);
  const tool = useDraw((s) => s.tool);
  const style = useDraw((s) => s.style);
  const ids = pickedIds({ selected, picked });
  if (moving) return null;
  if (ids.length > 0) {
    if (!roomy && details !== (selected ?? "many")) return null;
    const block = blocks.find((b) => b.id === selected);
    if (block) return <BlockPanel block={block} />;
    return (
      <ShapePanel shapes={shapes.filter((s) => ids.includes(s.id))} ids={ids} />
    );
  }
  const kind = styledBy(tool);
  if (!roomy || !kind) return null;
  return (
    <aside
      aria-label="How it will look"
      data-float="panel"
      className="panel absolute top-[4.4rem] right-0 grid max-h-[calc(100%-9rem)] w-[17.5rem] gap-4 overflow-y-auto p-4"
    >
      <ColorField
        value={style.color}
        onChange={(color) => color && void setStyle({ color })}
      />
      <LookFields kinds={[kind]} value={style} />
    </aside>
  );
}
