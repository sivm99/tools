import { useSelector } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { z } from "zod";

import { RASTER_FORMATS } from "@/components/svg/raster";
import { rasterQuery } from "@/components/svg/raster-query";
import { ICON_SIZES } from "@/components/svg/raster-size";
import { svgIntake } from "@/components/svg/svg-file";
import { SvgSheet } from "@/components/svg/svg-sheet";
import { ToggleChips } from "@/components/svg/toggle-chips";
import { Notice } from "@/components/ui/notice";
import { RunButton } from "@/components/workbench/run-button";
import { Artboard, fitWidth, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useDebounced } from "@/hooks/use-debounced";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { blobUrl, cn, download, formatBytes, plural } from "@/lib/utils";
import { zip } from "@/lib/zip";
import { useFiles } from "@/stores/files-store";

const zToImage = z.object({
  by: z.enum(["scale", "exact", "icons"]).default("scale"),
  scales: z.array(z.number().int().min(1).max(8)).min(1).max(8).default([2]),
  width: z.number().int().min(0).max(8192).default(0),
  height: z.number().int().min(0).max(8192).default(0),
  format: z.enum(RASTER_FORMATS).default("png"),
  quality: z.number().int().min(10).max(100).default(90),
  clear: z.boolean().default(true),
  background: z
    .string()
    .regex(/^#[0-9a-f]{6}$/)
    .default("#ffffff"),
  padding: z.number().int().min(0).max(40).default(0),
});
const intake = svgIntake();

function ToImagePage() {
  const form = useToolForm(zToImage);
  const values = useSelector(form.store, (s) => s.values);
  const {
    by,
    scales,
    width,
    height,
    format,
    quality,
    clear,
    background,
    padding,
  } = useDebounced(values, 200);
  const isClear = values.clear && values.format !== "jpeg";
  const items = useFiles((s) => s.svg);
  const [current] = items;
  const client = useQueryClient();
  const queryFor = (item: typeof current) =>
    rasterQuery(
      client,
      item,
      { by, scales, width, height },
      {
        format,
        quality,
        padding,
        background: clear && format !== "jpeg" ? null : background,
      },
    );
  const { data, error, isFetching } = useQuery(queryFor(current));
  const biggest = data?.at(-1);
  const save = useMutation({
    mutationFn: async () => {
      const files: File[] = [];
      for (const item of items)
        files.push(
          ...(await client.ensureQueryData(queryFor(item))).map((p) => p.file),
        );
      download(
        files.length === 1 ? files[0]! : await zip(files, "pictures.zip"),
      );
    },
  });
  const total = (data?.length ?? 0) * items.length;

  return (
    <Workbench
      settings={
        <>
          <form.AppField name="by">
            {(f) => (
              <f.SegmentedField
                label="Size"
                options={[
                  { value: "scale", label: "Scale" },
                  { value: "exact", label: "Exact" },
                  { value: "icons", label: "App icons" },
                ]}
              />
            )}
          </form.AppField>
          {values.by === "scale" && (
            <form.AppField name="scales">
              {() => (
                <ToggleChips
                  label="Save at"
                  options={[1, 2, 3, 4]}
                  format={(n) => `${n}×`}
                />
              )}
            </form.AppField>
          )}
          {values.by === "exact" && (
            <div className="grid grid-cols-2 gap-3">
              <form.AppField name="width">
                {(f) => <f.NumberField label="Width" unit="px" />}
              </form.AppField>
              <form.AppField name="height">
                {(f) => <f.NumberField label="Height" unit="px" />}
              </form.AppField>
            </div>
          )}
          {values.by === "icons" && (
            <p className="text-sm text-muted">
              Squares of {ICON_SIZES.join(", ")} px, for browser tabs and home
              screens.
            </p>
          )}
          <form.AppField name="format">
            {(f) => (
              <f.SegmentedField
                label="Save as"
                options={[
                  { value: "png", label: "PNG" },
                  { value: "webp", label: "WebP" },
                  { value: "jpeg", label: "JPEG" },
                ]}
              />
            )}
          </form.AppField>
          {values.format !== "png" && (
            <form.AppField name="quality">
              {(f) => <f.SliderField label="Quality" min={10} max={100} />}
            </form.AppField>
          )}
          <form.AppField name="padding">
            {(f) => (
              <f.SliderField
                label="Space around"
                min={0}
                max={40}
                format={(n) => `${n}%`}
              />
            )}
          </form.AppField>
          {values.format !== "jpeg" && (
            <form.AppField name="clear">
              {(f) => <f.SwitchField label="See-through background" />}
            </form.AppField>
          )}
          {!isClear && (
            <form.AppField name="background">
              {(f) => <f.ColorField label="Background" />}
            </form.AppField>
          )}
        </>
      }
      action={
        <>
          <Notice error={save.error ?? error} />
          {data && (
            <ul className="grid gap-0.5 font-mono text-sm text-muted tabular-nums">
              {data.map((p) => (
                <li key={p.width} className="flex justify-between">
                  {p.width} × {p.height}
                  <b className="font-medium text-fg">
                    {formatBytes(p.file.size)}
                  </b>
                </li>
              ))}
            </ul>
          )}
          {data?.some((p) => p.capped) && (
            <p className="text-[13px] text-muted">
              Kept to the largest size every browser can draw.
            </p>
          )}
          <RunButton
            busy={save.isPending}
            disabled={!data}
            onClick={() => save.mutate()}
          >
            <Download />
            {total > 1 ? `Download ${plural(total, "picture")}` : "Download"}
          </RunButton>
        </>
      }
    >
      <SvgSheet intake={intake}>
        <Stage>
          {biggest && (
            <Artboard
              className={cn(
                "mb-8 transition-opacity sm:mb-0",
                isFetching && "opacity-70",
              )}
              label={`${biggest.width} × ${biggest.height} · ${biggest.file.type.slice(6).toUpperCase()}`}
            >
              <img
                src={blobUrl(biggest.file)}
                alt="What you will get"
                draggable={false}
                className="checker block"
                style={{
                  aspectRatio: `${biggest.width} / ${biggest.height}`,
                  width: fitWidth(biggest.width, biggest.height),
                }}
              />
            </Artboard>
          )}
        </Stage>
      </SvgSheet>
    </Workbench>
  );
}

export const Route = createFileRoute("/svg/to-image")({
  ...toolSearch(zToImage),
  head: toolHead("/svg/to-image"),
  component: ToImagePage,
});
