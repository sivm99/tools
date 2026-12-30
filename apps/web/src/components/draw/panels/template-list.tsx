import { BLOCK, layoutDrawing, structures } from "$/lib/draw";

import { Help } from "@/components/help/help";
import { cn } from "@/lib/utils";

import { blockPaint } from "../look/colors";
import { connector } from "../look/connector";
import { placeTemplate, plant, type Template, TEMPLATES } from "../templates";
import { closeAround } from "./popover";

/** The tree itself, drawn small by the same rules as on the page. */
function Preview({ template }: { template: Template }) {
  let n = 0;
  const blocks = plant(template, () => String(++n));
  const spots = layoutDrawing(blocks);
  const { x0, x1, y0, y1 } = structures(blocks, spots).values().next().value!;
  return (
    <svg
      viewBox={`${x0 - 8} ${y0 - 8} ${x1 - x0 + 16} ${y1 - y0 + 16}`}
      className="h-full w-full"
      aria-hidden
    >
      {blocks.map((b) => {
        const up = b.parent && spots.get(b.parent);
        if (!up) return null;
        const to = { ...spots.get(b.id)!, size: 1 };
        return (
          <path
            key={b.id}
            d={connector({ ...up, size: 1 }, to, template.look)}
            fill="none"
            stroke="var(--branch)"
            strokeWidth={9}
          />
        );
      })}
      {blocks.map((b) => {
        const { x, y, h } = spots.get(b.id)!;
        const paint = blockPaint(b);
        return (
          <rect
            key={b.id}
            x={x - BLOCK.width / 2}
            y={y}
            width={BLOCK.width}
            height={h}
            rx={b.kind === "person" ? h / 2 : 16}
            fill={paint.fill}
            stroke={paint.edge}
            strokeWidth={9}
          />
        );
      })}
    </svg>
  );
}

export const Templates = ({ className }: { className?: string }) => (
  <ul className={cn("grid grid-cols-2 gap-2", className)}>
    {TEMPLATES.map((template) => (
      <li key={template.id}>
        <button
          type="button"
          onClick={(e) => {
            closeAround(e.currentTarget);
            placeTemplate(template);
          }}
          className="group grid h-full w-full content-start rounded-control border bg-bg p-2.5 text-left transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-accent"
        >
          <span className="block h-16">
            <Preview template={template} />
          </span>
          <span className="mt-2 block text-sm font-medium">
            {template.name}
          </span>
          <span className="block text-xs text-muted">{template.about}</span>
        </button>
      </li>
    ))}
  </ul>
);

export const TemplateList = () => (
  <>
    <p className="flex items-center gap-1.5 px-2 pt-1 pb-1.5 text-sm font-medium">
      Start from a tree <Help topic="/draw#templates" label="Trees" />
    </p>
    <Templates />
  </>
);
