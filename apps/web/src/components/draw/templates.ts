import {
  type Block,
  type BlockKind,
  bound,
  type DrawColor,
  freePlace,
  newBlock,
  type Side,
  structures,
  type TreeLook,
} from "$/lib/draw";

import { fit, pageMiddle } from "./canvas/camera";
import { insertTree } from "./store/add";
import { drawingNow, newId } from "./store/state";

type Seed = {
  label: string;
  kind?: BlockKind;
  role?: string;
  color?: DrawColor;
  side?: Side;
  kids?: Seed[];
};
export type Template = {
  id: string;
  name: string;
  about: string;
  look: TreeLook;
  seed: Seed;
};

const person = (label: string, role = "", kids: Seed[] = []): Seed => ({
  label,
  role,
  kind: "person",
  kids,
});
const to = (side: Side, label: string, color: DrawColor, kids: string[]) => ({
  label,
  color,
  side,
  kids: kids.map((kid) => ({ label: kid, color, side })),
});

export const TEMPLATES: readonly Template[] = [
  {
    id: "org",
    name: "Org chart",
    about: "Who works with whom",
    look: { lines: "elbow", flow: "down" },
    seed: person("Name", "Director", [
      person("Name", "Design", [person("Name", "Designer")]),
      person("Name", "Engineering", [
        person("Name", "Developer"),
        person("Name", "Developer"),
      ]),
      person("Name", "Sales", [person("Name", "Account manager")]),
    ]),
  },
  {
    id: "decision",
    name: "Decision tree",
    about: "One question at a time",
    look: { lines: "straight", flow: "down" },
    seed: {
      label: "First question?",
      kids: [
        {
          label: "Yes: ask the next one",
          color: "green",
          side: "left",
          kids: [
            { label: "Yes: do this", color: "green", side: "left" },
            { label: "No: do that", color: "red", side: "right" },
          ],
        },
        { label: "No: stop here", color: "red", side: "right" },
      ],
    },
  },
  {
    id: "family",
    name: "Family tree",
    about: "Generations, top to bottom",
    look: { lines: "elbow", flow: "down" },
    seed: person("Grandparents", "", [
      person("Aunt", "", [person("Cousin")]),
      person("Parents", "", [person("Me"), person("Sister")]),
      person("Uncle"),
    ]),
  },
  {
    id: "mind",
    name: "Mind map",
    about: "Ideas to both sides",
    look: { lines: "curved", flow: "across" },
    seed: {
      label: "Main idea",
      kids: [
        to("right", "First topic", "blue", ["Detail", "Detail"]),
        to("right", "Second topic", "green", ["Detail"]),
        to("left", "Third topic", "orange", ["Detail", "Detail"]),
        to("left", "Fourth topic", "purple", ["Detail"]),
      ],
    },
  },
];

function grow(seed: Seed, parent: string | null, id: () => string): Block[] {
  const { label, kind = "block", role = "", color = null, kids = [] } = seed;
  const block: Block = {
    ...newBlock(id(), kind, parent, seed.side ?? "below"),
    label,
    role,
    color,
  };
  return [block, ...kids.flatMap((kid) => grow(kid, block.id, id))];
}

export function plant({ seed, look }: Template, id: () => string = newId) {
  const [top, ...rest] = grow(seed, null, id);
  return [{ ...top!, ...look }, ...rest];
}

/** In the middle of an empty page, or beside everything that is there. */
export function placeTemplate(template: Template) {
  const [top, ...rest] = plant(template);
  const drawing = drawingNow();
  const { x0, x1, y0, y1 } = structures([top!, ...rest]).get(top!.id)!;
  const isEmpty = drawing.blocks.length + drawing.shapes.length === 0;
  const free = freePlace(drawing);
  const middle = pageMiddle();
  const at = isEmpty
    ? { x: middle.x - (x0 + x1) / 2, y: middle.y - (y0 + y1) / 2 }
    : { x: free.x - 100 - x0, y: free.y - y0 };
  if (insertTree([{ ...top!, dx: bound(at.x), dy: bound(at.y) }, ...rest]))
    fit();
}
