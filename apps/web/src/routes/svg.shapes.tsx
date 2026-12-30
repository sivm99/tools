import { useSelector } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Dices, Download, Image, Undo2 } from "lucide-react";
import { z } from "zod";

import { copyText } from "@/components/image/copy";
import { rasterize } from "@/components/svg/raster";
import { ShapeCanvas } from "@/components/svg/shapes/canvas";
import { canMove, shapeSvg } from "@/components/svg/shapes/draw";
import {
  KindPicker,
  type Palette,
  Palettes,
} from "@/components/svg/shapes/pickers";
import {
  readSize,
  SHAPE_KINDS,
  type ShapeKind,
} from "@/components/svg/shapes/scene";
import { svgFile } from "@/components/svg/svg-file";
import { toCss } from "@/components/svg/to-code";
import { parseSvg } from "@/components/svg/xml";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Artboard, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { download, formatBytes } from "@/lib/utils";

const SIZES = [
  { value: "1080x1080", label: "Square, 1080 × 1080" },
  { value: "1920x1080", label: "Wide, 1920 × 1080" },
  { value: "1200x630", label: "Link preview, 1200 × 630" },
  { value: "1080x1920", label: "Phone, 1080 × 1920" },
  { value: "512x512", label: "Small, 512 × 512" },
] as const;
const hex = (fallback: string) =>
  z
    .string()
    .regex(/^#[0-9a-f]{6}$/)
    .default(fallback);

const zShapes = z.object({
  kind: z.enum(SHAPE_KINDS).default("blob"),
  seed: z.number().int().min(0).max(99_999).default(2026),
  complexity: z.number().int().min(3).max(12).default(6),
  contrast: z.number().int().min(0).max(100).default(60),
  layers: z.number().int().min(1).max(8).default(5),
  from: hex("#5b2bd9"),
  to: hex("#ffb27a"),
  solid: z.boolean().default(true),
  paper: hex("#120b2e"),
  size: z.enum(SIZES.map((s) => s.value)).default("1080x1080"),
  points: z.string().max(140).default(""),
  move: z.boolean().default(true),
  moving: z.boolean().default(false),
});

const LABELS: Record<
  ShapeKind,
  [complexity: string, contrast: string, layers: string]
> = {
  blob: ["Corners", "Wildness", "Layers"],
  waves: ["Bumps", "Height", "Layers"],
  topo: ["Hills", "Roughness", "Height lines"],
  dots: ["How many", "Difference in size", "Sizes"],
  grid: ["How many", "Bend", "Colours"],
  mesh: ["How many", "Mix of colours", "Shades"],
};

function ShapesPage() {
  const form = useToolForm(zShapes);
  const { move, moving, ...settings } = useSelector(
    form.store,
    (s) => s.values,
  );
  const { kind, seed, size, from, to, solid, points } = settings;
  const [complexity, contrast, layers] = LABELS[kind];
  const svg = shapeSvg(settings, moving);
  const name = `${kind}-${seed}.svg`;
  const savePng = useMutation({
    mutationFn: async () => {
      const look = {
        format: "png",
        quality: 100,
        background: null,
        padding: 0,
      } as const;
      download(
        await rasterize(
          parseSvg(shapeSvg(settings)),
          readSize(size),
          look,
          name,
        ),
      );
    },
  });
  const pickPalette = (palette: Palette) => {
    form.setFieldValue("from", palette.from);
    form.setFieldValue("to", palette.to);
    form.setFieldValue("paper", palette.paper);
  };

  return (
    <Workbench
      settings={
        <>
          <form.AppField name="kind">
            {() => <KindPicker from={from} to={to} />}
          </form.AppField>
          <form.AppField name="seed">
            {(f) => (
              <Button
                onClick={() => {
                  form.setFieldValue("points", "");
                  f.handleChange(Math.floor(Math.random() * 100_000));
                }}
              >
                <Dices className="text-accent" />
                Shuffle
              </Button>
            )}
          </form.AppField>
          <div className="grid gap-2">
            <form.AppField name="complexity">
              {(f) => <f.SliderField label={complexity} min={3} max={12} />}
            </form.AppField>
            <form.AppField name="contrast">
              {(f) => <f.SliderField label={contrast} min={0} max={100} />}
            </form.AppField>
            <form.AppField name="layers">
              {(f) => <f.SliderField label={layers} min={1} max={8} />}
            </form.AppField>
          </div>
          <div className="grid gap-3">
            <Palettes onPick={pickPalette} />
            <div className="grid grid-cols-2 gap-3">
              <form.AppField name="from">
                {(f) => <f.ColorField label="From" />}
              </form.AppField>
              <form.AppField name="to">
                {(f) => <f.ColorField label="To" />}
              </form.AppField>
            </div>
            <form.AppField name="solid">
              {(f) => <f.SwitchField label="Fill the background" />}
            </form.AppField>
            {solid && (
              <form.AppField name="paper">
                {(f) => <f.ColorField label="Background" />}
              </form.AppField>
            )}
          </div>
          <form.AppField name="size">
            {(f) => <f.SelectField label="Size" options={SIZES} />}
          </form.AppField>
          <div className="grid gap-1">
            <form.AppField name="move">
              {(f) => <f.SwitchField label="Move on screen" />}
            </form.AppField>
            {canMove(kind) && (
              <form.AppField name="moving">
                {(f) => (
                  <f.SwitchField
                    label="Save it moving"
                    hint="The SVG plays by itself, with no script."
                  />
                )}
              </form.AppField>
            )}
          </div>
        </>
      }
      action={
        <>
          <Notice error={savePng.error} />
          <div className="grid grid-cols-[1fr_auto_auto] gap-2">
            <Button look="primary" onClick={() => download(svgFile(svg, name))}>
              <Download />
              SVG
              <span className="font-mono text-xs whitespace-nowrap opacity-75">
                {formatBytes(svg.length)}
              </span>
            </Button>
            <Button
              className="px-3"
              disabled={savePng.isPending}
              onClick={() => savePng.mutate()}
            >
              <Image />
              PNG
            </Button>
            <Button
              className="px-3"
              onClick={() => void copyText(toCss(parseSvg(svg), kind), "CSS")}
            >
              <Copy />
              CSS
            </Button>
          </div>
        </>
      }
    >
      <Stage
        overlay={
          points && kind === "blob" ? (
            <Button
              className="absolute right-3 bottom-3 px-3 text-sm"
              onClick={() => form.setFieldValue("points", "")}
            >
              <Undo2 />
              Undo
            </Button>
          ) : null
        }
      >
        <Artboard label={size.replace("x", " × ")} className="mb-8 sm:mb-0">
          <form.AppField name="points">
            {(f) => (
              <ShapeCanvas
                settings={settings}
                move={move}
                onPoints={f.handleChange}
              />
            )}
          </form.AppField>
        </Artboard>
      </Stage>
    </Workbench>
  );
}

export const Route = createFileRoute("/svg/shapes")({
  ...toolSearch(zShapes),
  head: toolHead("/svg/shapes"),
  component: ShapesPage,
});
