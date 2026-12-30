import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";

import { CodeOutput } from "@/components/image/copy";
import { dataUrl, EMBEDS } from "@/components/image/embed";
import { FileStrip } from "@/components/image/file-strip";
import { imageIntake } from "@/components/image/image-intake";
import { useSize } from "@/components/image/picture";
import { Notice } from "@/components/ui/notice";
import { DropZone } from "@/components/workbench/drop-zone";
import { Artboard, fitWidth, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { blobUrl, formatBytes } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

const zBase64 = z.object({
  as: z.enum(["uri", "css", "html", "markdown"]).default("uri"),
});
const intake = imageIntake();
const SENSIBLE = 32 * 1024;

const LABELS = {
  uri: "Data URI",
  css: "CSS",
  html: "HTML",
  markdown: "Markdown",
};

function Base64Page() {
  const form = useToolForm(zBase64);
  const as = useSelector(form.store, (s) => s.values.as);
  const current = useFiles((s) => s.image[0]);
  const size = useSize(current);
  const { data: url, error } = useQuery({
    queryKey: ["data-url", current?.id],
    queryFn: () => dataUrl(current!.file),
    enabled: !!current,
  });
  const code = url && size && EMBEDS[as](url, size);

  return (
    <Workbench
      settings={
        <>
          <Notice error={error} />
          <form.AppField name="as">
            {(f) => (
              <f.SegmentedField
                label="Write it as"
                columns={2}
                options={[
                  { value: "uri", label: LABELS.uri },
                  { value: "css", label: LABELS.css },
                  { value: "html", label: LABELS.html },
                  { value: "markdown", label: LABELS.markdown },
                ]}
              />
            )}
          </form.AppField>
          {current && code && (
            <>
              <p className="flex justify-between gap-3 font-mono text-sm tabular-nums">
                <span className="text-muted">
                  {formatBytes(current.file.size)} →{" "}
                  <b className="text-fg">{formatBytes(code.length)}</b>
                </span>
                <span className="text-muted">
                  +{Math.round((code.length / current.file.size - 1) * 100)}%
                </span>
              </p>
              {code.length > SENSIBLE && (
                <p className="rounded-control border bg-bg px-3 py-2.5 text-sm leading-snug">
                  That's a lot of text for a page. A normal file loads faster
                  above {formatBytes(SENSIBLE)}.{" "}
                  <Link
                    to="/image/compress"
                    className="font-medium text-accent underline underline-offset-2"
                  >
                    Make it smaller first
                  </Link>
                </p>
              )}
              <CodeOutput label={LABELS[as]} code={code} />
            </>
          )}
          <p className="text-[13px] leading-snug text-muted">
            The picture stays on your device. The text holds the file as it is,
            with any location in it.
          </p>
        </>
      }
    >
      <DropZone intake={intake}>
        <FileStrip intake={intake} />
        <Stage>
          {current && size && (
            <Artboard label={`${size.width} × ${size.height}`}>
              <img
                src={blobUrl(current.file)}
                alt={current.file.name}
                className="checker"
                style={{ width: fitWidth(size.width, size.height) }}
              />
            </Artboard>
          )}
        </Stage>
      </DropZone>
    </Workbench>
  );
}

export const Route = createFileRoute("/image/base64")({
  ...toolSearch(zBase64),
  head: toolHead("/image/base64"),
  component: Base64Page,
});
