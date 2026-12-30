import { useSelector } from "@tanstack/react-form";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";

import { CodeOutput } from "@/components/image/copy";
import {
  ICON_HTML,
  iconFiles,
  makeIcons,
  zFavicon,
} from "@/components/image/favicon";
import { FaviconPreview } from "@/components/image/favicon-preview";
import { FileStrip } from "@/components/image/file-strip";
import { imageIntake } from "@/components/image/image-intake";
import { pixelsQuery } from "@/components/image/picture";
import { Notice } from "@/components/ui/notice";
import { DropZone } from "@/components/workbench/drop-zone";
import { RunButton } from "@/components/workbench/run-button";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useDebounced } from "@/hooks/use-debounced";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { download } from "@/lib/utils";
import { zip } from "@/lib/zip";
import { useFiles } from "@/stores/files-store";

const intake = imageIntake();
const percent = (value: number) => `${value}%`;

function FaviconPage() {
  const form = useToolForm(zFavicon);
  const options = useSelector(form.store, (s) => s.values);
  const current = useFiles((s) => s.image[0]);
  const { data: source, error } = useQuery(pixelsQuery(current));
  const settled = useDebounced(options, 60);
  const { data: set } = useQuery({
    queryKey: ["favicon", current?.id, settled],
    queryFn: () => makeIcons(source!, settled),
    enabled: !!source,
    placeholderData: keepPreviousData,
  });
  const save = useMutation({
    mutationFn: async () =>
      download(
        await zip(iconFiles(await makeIcons(source!, options)), "favicon.zip"),
      ),
  });

  return (
    <Workbench
      settings={
        <>
          <form.AppField name="name">
            {(f) => (
              <f.TextField
                label="Name of the site"
                maxLength={60}
                hint="Shown under the icon on a home screen."
              />
            )}
          </form.AppField>
          <form.AppField name="fit">
            {(f) => (
              <f.SegmentedField
                label="Picture"
                options={[
                  { value: "whole", label: "Show all of it" },
                  { value: "fill", label: "Fill the square" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="padding">
            {(f) => (
              <f.SliderField
                label="Space around it"
                min={0}
                max={40}
                format={percent}
              />
            )}
          </form.AppField>
          <form.AppField name="radius">
            {(f) => (
              <f.SliderField
                label="Round corners"
                min={0}
                max={50}
                format={percent}
              />
            )}
          </form.AppField>
          <form.AppField name="background">
            {(f) => <f.ColorField label="Background" />}
          </form.AppField>
          <form.AppField name="filled">
            {(f) => (
              <f.SwitchField
                label="Background in browser tabs"
                hint="Phones always get it: they show clear parts as black."
              />
            )}
          </form.AppField>
          <CodeOutput label="HTML for the page's head" code={ICON_HTML} />
        </>
      }
      action={
        <>
          <Notice error={save.error ?? error} />
          <RunButton
            busy={save.isPending}
            disabled={!source}
            onClick={() => save.mutate()}
          >
            <Download />
            Download all icons
          </RunButton>
          <p className="text-center text-[13px] text-muted">
            favicon.ico, four PNGs and site.webmanifest.
          </p>
        </>
      }
    >
      <DropZone intake={intake}>
        <FileStrip intake={intake} />
        <Stage>
          {current && set && <FaviconPreview set={set} name={options.name} />}
        </Stage>
      </DropZone>
    </Workbench>
  );
}

export const Route = createFileRoute("/image/favicon")({
  ...toolSearch(zFavicon),
  head: toolHead("/image/favicon"),
  component: FaviconPage,
});
