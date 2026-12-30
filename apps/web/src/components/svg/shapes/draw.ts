import { drawBlob } from "./blob";
import { drawDots, drawGrid, drawMesh } from "./patterns";
import {
  type Draw,
  readSize,
  type Scene,
  sceneToSvg,
  type ShapeKind,
  type ShapeSettings,
} from "./scene";
import { drawTopo } from "./topo";
import { drawWaves } from "./waves";

const DRAW: Record<ShapeKind, Draw> = {
  blob: drawBlob,
  waves: drawWaves,
  topo: drawTopo,
  dots: drawDots,
  grid: drawGrid,
  mesh: drawMesh,
};

/** Everything on the sheet at one moment of the loop. Phase 0 is the still picture. */
export function draw(settings: ShapeSettings, phase = 0): Scene {
  const box = readSize(settings.size);
  return {
    ...box,
    paper: settings.solid ? settings.paper : null,
    ...DRAW[settings.kind](settings, box, phase),
  };
}

/** Only shapes that keep the same number of curves can move inside a file. */
export const canMove = (kind: ShapeKind) => kind === "blob" || kind === "waves";

export const shapeSvg = (settings: ShapeSettings, moving = false) =>
  sceneToSvg(
    moving && canMove(settings.kind)
      ? [0, 1, 2, 3, 4, 5].map((i) => draw(settings, i / 6))
      : [draw(settings)],
  );
