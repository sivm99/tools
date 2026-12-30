import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { CodeOutput, copyText } from "@/components/image/copy";
import { FileStrip } from "@/components/image/file-strip";
import { imageIntake } from "@/components/image/image-intake";
import { Loupe } from "@/components/image/loupe";
import { inkOn, palette, write } from "@/components/image/palette-math";
import { context, pixelsQuery, scaleDown } from "@/components/image/picture";
import { Notice } from "@/components/ui/notice";
import { DropZone } from "@/components/workbench/drop-zone";
import { Artboard, fitWidth, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { blobUrl } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

const zPalette = z.object({
  count: z.number().int().min(2).max(12).default(6),
  as: z.enum(["hex", "oklch", "rgb"]).default("hex"),
  copy: z.enum(["css", "tailwind"]).default("css"),
});
const intake = imageIntake();
const SAMPLE = 256;

function mainColours(canvas: OffscreenCanvas, count: number) {
  const scale = Math.min(1, SAMPLE / Math.max(canvas.width, canvas.height));
  const small = scaleDown(
    canvas,
    Math.max(1, Math.round(canvas.width * scale)),
    Math.max(1, Math.round(canvas.height * scale)),
  );
  const { data } = context(small).getImageData(0, 0, small.width, small.height);
  return palette(data, count);
}

function PalettePage() {
  const form = useToolForm(zPalette);
  const { count, as, copy } = useSelector(form.store, (s) => s.values);
  const current = useFiles((s) => s.image[0]);
  const { data: pixels, error } = useQuery(pixelsQuery(current));
  const { data: swatches = [] } = useQuery({
    queryKey: ["palette", current?.id, count],
    queryFn: () => mainColours(pixels!, count),
    enabled: !!pixels,
  });
  const lines = swatches.map(({ rgb }, i) =>
    copy === "css"
      ? `  --colour-${i + 1}: ${write(rgb, as)};`
      : `  --color-picture-${i + 1}: ${write(rgb, as)};`,
  );

  return (
    <Workbench
      settings={
        <>
          <Notice error={error} />
          <form.AppField name="count">
            {(f) => <f.SliderField label="Colours" min={2} max={12} />}
          </form.AppField>
          <form.AppField name="as">
            {(f) => (
              <f.SegmentedField
                label="Write them as"
                options={[
                  { value: "hex", label: "HEX" },
                  { value: "oklch", label: "OKLCH" },
                  { value: "rgb", label: "RGB" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="copy">
            {(f) => (
              <f.SegmentedField
                label="Take them all"
                options={[
                  { value: "css", label: "CSS variables" },
                  { value: "tailwind", label: "Tailwind theme" },
                ]}
              />
            )}
          </form.AppField>
          {swatches.length > 0 && (
            <CodeOutput
              label={copy === "css" ? "CSS variables" : "Tailwind theme"}
              code={[
                copy === "css" ? ":root {" : "@theme {",
                ...lines,
                "}",
              ].join("\n")}
            />
          )}
        </>
      }
    >
      <DropZone intake={intake}>
        <FileStrip intake={intake} />
        <Stage>
          {current && pixels && (
            <Artboard>
              <div
                className="checker relative max-w-full"
                style={{
                  aspectRatio: `${pixels.width} / ${pixels.height}`,
                  width: fitWidth(pixels.width, pixels.height, "50dvh"),
                }}
              >
                <img
                  src={blobUrl(current.file)}
                  alt={current.file.name}
                  className="size-full"
                />
                <Loupe pixels={pixels} as={as} />
              </div>
            </Artboard>
          )}
        </Stage>
        {swatches.length > 0 && (
          <p className="px-1 pt-3 text-sm text-muted">
            Tap a colour to copy it, or pick any other from the picture.
          </p>
        )}
        <ul
          aria-label="Main colours"
          className="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]"
        >
          {swatches.map(({ rgb, share }) => {
            const text = write(rgb, as);
            return (
              <li key={text}>
                <button
                  type="button"
                  onClick={() => void copyText(text, text)}
                  aria-label={`Copy ${text}`}
                  className="flex h-28 w-full flex-col justify-end rounded-control border p-3 text-left transition-transform duration-200 ease-out-quint hover:-translate-y-1 active:translate-y-0"
                  style={{ background: write(rgb, "hex"), color: inkOn(rgb) }}
                >
                  <span className="font-mono text-[13px] leading-tight font-medium">
                    {text}
                  </span>
                  <span className="font-mono text-xs">
                    {Math.max(1, Math.round(share * 100))}%
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </DropZone>
    </Workbench>
  );
}

export const Route = createFileRoute("/image/palette")({
  ...toolSearch(zPalette),
  head: toolHead("/image/palette"),
  component: PalettePage,
});
