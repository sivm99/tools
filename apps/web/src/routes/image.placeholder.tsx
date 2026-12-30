import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { CodeOutput } from "@/components/image/copy";
import { EMBEDS } from "@/components/image/embed";
import { FileStrip } from "@/components/image/file-strip";
import { imageIntake } from "@/components/image/image-intake";
import type { Size } from "@/components/image/picture";
import { PlaceholderDemo } from "@/components/image/placeholder-demo";
import { Notice } from "@/components/ui/notice";
import { DropZone } from "@/components/workbench/drop-zone";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { askTool } from "@/lib/api";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { formatBytes } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

const zPlaceholder = z.object({
  as: z.enum(["uri", "css", "html"]).default("uri"),
});
const intake = imageIntake();
const LABELS = { uri: "Data URL", css: "CSS", html: "HTML" };

const WRITE = {
  uri: EMBEDS.uri,
  css: (url: string) => `background: url("${url}") center / cover no-repeat;`,
  html: (url: string, { width, height }: Size) =>
    `<img src="photo.jpg" width="${width}" height="${height}" alt="" loading="lazy"\n  style="background: url('${url}') center / cover no-repeat">`,
};

function PlaceholderPage() {
  const form = useToolForm(zPlaceholder);
  const as = useSelector(form.store, (s) => s.values.as);
  const current = useFiles((s) => s.image[0]);
  const { data, error } = useQuery({
    queryKey: ["placeholder", current?.id],
    queryFn: ({ signal }) =>
      askTool<Size & { dataUrl: string }>(
        "/image/placeholder",
        { file: current!.file },
        signal,
      ),
    enabled: !!current,
  });

  return (
    <Workbench
      settings={
        <>
          <Notice error={error} />
          <form.AppField name="as">
            {(f) => (
              <f.SegmentedField
                label="Write it as"
                options={[
                  { value: "uri", label: LABELS.uri },
                  { value: "css", label: LABELS.css },
                  { value: "html", label: LABELS.html },
                ]}
              />
            )}
          </form.AppField>
          {data && current && (
            <>
              <p className="flex justify-between gap-3 font-mono text-sm tabular-nums">
                <span className="text-muted">
                  {formatBytes(current.file.size)} picture
                </span>
                <b>{formatBytes(data.dataUrl.length)} preview</b>
              </p>
              <CodeOutput
                label={LABELS[as]}
                code={WRITE[as](data.dataUrl, data)}
              />
            </>
          )}
          <p className="text-[13px] leading-snug text-muted">
            Put it in the page itself, behind the real picture. It shows at
            once, and nothing jumps when the picture arrives.
          </p>
        </>
      }
    >
      <DropZone intake={intake}>
        <FileStrip intake={intake} />
        <Stage>
          {current && data && (
            <PlaceholderDemo
              key={current.id}
              file={current.file}
              size={data}
              preview={data.dataUrl}
            />
          )}
        </Stage>
      </DropZone>
    </Workbench>
  );
}

export const Route = createFileRoute("/image/placeholder")({
  ...toolSearch(zPlaceholder),
  head: toolHead("/image/placeholder"),
  component: PlaceholderPage,
});
