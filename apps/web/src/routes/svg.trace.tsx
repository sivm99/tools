import { type TraceOptions, zTraceOptions } from "$/lib/tools/svg";
import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Copy, Download, Droplets } from "lucide-react";
import { z } from "zod";

import { Compare } from "@/components/image/compare";
import { copyText } from "@/components/image/copy";
import { FileStrip } from "@/components/image/file-strip";
import { imageIntake } from "@/components/image/image-intake";
import { Drawing } from "@/components/svg/drawing";
import { showSize } from "@/components/svg/svg-size";
import { TRACE_PRESETS, traceQuery } from "@/components/svg/trace-query";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { DropZone } from "@/components/workbench/drop-zone";
import { RunButton } from "@/components/workbench/run-button";
import { Artboard, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useDebounced } from "@/hooks/use-debounced";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { blobUrl, cn, download, formatBytes, plural } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

const zTrace = z.object({
  view: z.enum(["compare", "result", "outline"]).default("compare"),
  ...zTraceOptions.shape,
});
const intake = imageIntake(1);

function TracePage() {
  const form = useToolForm(zTrace);
  const { view, ...options } = useSelector(form.store, (s) => s.values);
  const [current] = useFiles((s) => s.image);
  const { data, error, isFetching } = useQuery(
    traceQuery(current, useDebounced(options, 350)),
  );
  const applyPreset = (preset: TraceOptions) => {
    for (const [name, value] of Object.entries(preset))
      form.setFieldValue(name as keyof TraceOptions, value as never);
  };
  const isOn = (preset: TraceOptions) =>
    Object.entries(preset).every(
      ([name, value]) => options[name as keyof TraceOptions] === value,
    );
  const label =
    data && `${plural(data.shapes, "shape")} · ${formatBytes(data.file.size)}`;

  return (
    <Workbench
      settings={
        <>
          <div
            role="group"
            aria-label="Start from"
            className="flex flex-wrap gap-1.5"
          >
            {TRACE_PRESETS.map(({ name, options: preset }) => (
              <Button
                key={name}
                aria-pressed={isOn(preset)}
                onClick={() => applyPreset(preset)}
                className="grow px-3 text-sm aria-pressed:border-accent aria-pressed:bg-accent-soft"
              >
                {name}
              </Button>
            ))}
          </div>
          <form.AppField name="view">
            {(f) => (
              <f.SegmentedField
                label="Show"
                options={[
                  { value: "compare", label: "Compare" },
                  { value: "result", label: "Result" },
                  { value: "outline", label: "Outline" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="mode">
            {(f) => (
              <f.SegmentedField
                label="Colours"
                options={[
                  { value: "color", label: "Colour" },
                  { value: "bw", label: "Black & white" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="curve">
            {(f) => (
              <f.SegmentedField
                label="Edges"
                options={[
                  { value: "spline", label: "Smooth" },
                  { value: "polygon", label: "Straight" },
                  { value: "pixel", label: "Pixels" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="speckle">
            {(f) => (
              <f.SliderField
                label="Ignore specks under"
                min={0}
                max={64}
                format={(n) => `${n} px`}
              />
            )}
          </form.AppField>
          {options.mode === "color" && (
            <>
              <form.AppField name="precision">
                {(f) => <f.SliderField label="Colour detail" min={1} max={8} />}
              </form.AppField>
              <form.AppField name="layers">
                {(f) => (
                  <f.SliderField
                    label="Merge close colours"
                    hint="Higher means fewer shapes."
                    min={0}
                    max={128}
                  />
                )}
              </form.AppField>
            </>
          )}
          {options.curve === "spline" && (
            <form.AppField name="corner">
              {(f) => (
                <f.SliderField
                  label="Round corners up to"
                  min={0}
                  max={180}
                  format={(n) => `${n}°`}
                />
              )}
            </form.AppField>
          )}
        </>
      }
      action={
        <>
          <Notice error={error} />
          <div className="flex gap-2">
            <RunButton
              busy={!!current && isFetching && !data}
              disabled={!data}
              onClick={() => data && download(data.file)}
            >
              <Download />
              Download
            </RunButton>
            <Button
              className="px-3.5"
              title="Copy the code"
              aria-label="Copy the code"
              disabled={!data}
              onClick={async () =>
                data && copyText(await data.file.text(), "Code")
              }
            >
              <Copy />
            </Button>
          </div>
          {data && (
            <Link
              to="/svg/recolor"
              onClick={() => useFiles.getState().replace("svg", [data.file])}
              className="hidden min-h-10 items-center justify-center gap-2 text-sm text-muted hover:text-fg lg:flex"
            >
              <Droplets className="size-4 text-accent" />
              Change its colours
            </Link>
          )}
        </>
      }
    >
      <DropZone intake={intake}>
        <FileStrip intake={intake} />
        <Stage>
          {current && data && view === "compare" && (
            <Artboard
              className={cn(
                "mb-8 transition-opacity sm:mb-0",
                isFetching && "opacity-70",
              )}
              label={label}
            >
              <Compare
                before={current.file}
                after={<img src={blobUrl(data.file)} alt="After" />}
                {...showSize(data.size)}
              />
            </Artboard>
          )}
          {data && view !== "compare" && (
            <Drawing
              file={view === "outline" ? data.outline : data.file}
              size={data.size}
              label={label}
              faded={isFetching}
            />
          )}
        </Stage>
      </DropZone>
    </Workbench>
  );
}

export const Route = createFileRoute("/svg/trace")({
  ...toolSearch(zTrace),
  head: toolHead("/svg/trace"),
  component: TracePage,
});
