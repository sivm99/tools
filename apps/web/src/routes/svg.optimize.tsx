import { useSelector } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download } from "lucide-react";
import { z } from "zod";

import { Compare } from "@/components/image/compare";
import { copyText } from "@/components/image/copy";
import { optimizeQuery } from "@/components/svg/optimize-query";
import { ShrinkNote } from "@/components/svg/shrink-note";
import { svgIntake, svgQuery } from "@/components/svg/svg-file";
import { SvgSheet } from "@/components/svg/svg-sheet";
import { showSize, sizeLabel } from "@/components/svg/svg-size";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { RunButton } from "@/components/workbench/run-button";
import { Artboard, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useDebounced } from "@/hooks/use-debounced";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { blobUrl, cn, download, plural } from "@/lib/utils";
import { zip } from "@/lib/zip";
import { useFiles } from "@/stores/files-store";

const zOptimize = z.object({
  precision: z.number().int().min(0).max(5).default(2),
  ids: z.boolean().default(true),
  merge: z.boolean().default(true),
  viewBox: z.boolean().default(true),
  fluid: z.boolean().default(false),
  scripts: z.boolean().default(true),
  pretty: z.boolean().default(false),
});
const intake = svgIntake();

function OptimizePage() {
  const form = useToolForm(zOptimize);
  const options = useSelector(form.store, (s) => s.values);
  const items = useFiles((s) => s.svg);
  const [current] = items;
  const client = useQueryClient();
  const source = useQuery(svgQuery(current));
  const { data, error, isFetching } = useQuery(
    optimizeQuery(current, useDebounced(options, 150)),
  );
  const save = useMutation({
    mutationFn: async () => {
      const done = await Promise.all(
        items.map((item) =>
          client.ensureQueryData(optimizeQuery(item, options)),
        ),
      );
      const files = done.map((d) => d.file);
      download(files.length === 1 ? files[0]! : await zip(files, "svgs.zip"));
    },
  });

  return (
    <Workbench
      settings={
        <>
          <form.AppField name="precision">
            {(f) => (
              <f.SliderField
                label="Decimals to keep"
                hint="Fewer is smaller. If curves look bent, go up."
                min={0}
                max={5}
              />
            )}
          </form.AppField>
          <div className="grid gap-1">
            <form.AppField name="merge">
              {(f) => <f.SwitchField label="Join paths that look alike" />}
            </form.AppField>
            <form.AppField name="ids">
              {(f) => <f.SwitchField label="Remove unused ids" />}
            </form.AppField>
            <form.AppField name="scripts">
              {(f) => <f.SwitchField label="Remove scripts" />}
            </form.AppField>
            <form.AppField name="viewBox">
              {(f) => (
                <f.SwitchField
                  label="Keep the viewBox"
                  hint="Lets the drawing scale."
                />
              )}
            </form.AppField>
            <form.AppField name="fluid">
              {(f) => (
                <f.SwitchField
                  label="Drop width and height"
                  hint="Your CSS decides the size."
                />
              )}
            </form.AppField>
            <form.AppField name="pretty">
              {(f) => <f.SwitchField label="Readable code" />}
            </form.AppField>
          </div>
        </>
      }
      action={
        <>
          <Notice error={save.error ?? error ?? source.error} />
          {data && current && (
            <div className="grid gap-0.5">
              <ShrinkNote before={current.file.size} after={data.file.size} />
              <ShrinkNote
                label="gzip"
                before={data.gzip.before}
                after={data.gzip.after}
              />
            </div>
          )}
          <div className="flex gap-2">
            <RunButton
              busy={save.isPending}
              disabled={!data}
              onClick={() => save.mutate()}
            >
              <Download />
              {items.length > 1
                ? `Download ${plural(items.length, "SVG")}`
                : "Download"}
            </RunButton>
            <Button
              disabled={!data}
              onClick={() => data && void copyText(data.text, "Code")}
            >
              <Copy />
              Copy
            </Button>
          </div>
        </>
      }
    >
      <SvgSheet intake={intake}>
        <Stage>
          {current && data && source.data && (
            <Artboard
              className={cn(
                "mb-8 transition-opacity sm:mb-0",
                isFetching && "opacity-70",
              )}
              label={sizeLabel(source.data.size)}
            >
              <Compare
                before={current.file}
                after={<img src={blobUrl(data.file)} alt="After" />}
                {...showSize(source.data.size)}
              />
            </Artboard>
          )}
        </Stage>
      </SvgSheet>
    </Workbench>
  );
}

export const Route = createFileRoute("/svg/optimize")({
  ...toolSearch(zOptimize),
  head: toolHead("/svg/optimize"),
  component: OptimizePage,
});
