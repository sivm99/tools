import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Notice } from "@/components/ui/notice";
import { DropZone } from "@/components/workbench/drop-zone";
import { RunButton } from "@/components/workbench/run-button";
import { Artboard, fitWidth, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useDebounced } from "@/hooks/use-debounced";
import { blobUrl, cn, download, formatBytes, plural } from "@/lib/utils";
import { zip } from "@/lib/zip";
import { type FileItem, useFiles } from "@/stores/files-store";

import { BatchResults } from "./batch-results";
import { Compare } from "./compare";
import { FileStrip } from "./file-strip";
import { imageIntake } from "./image-intake";
import { imageQuery, type ImageResult, type Settings } from "./image-query";
import { type Size, useSize } from "./picture";

const intake = imageIntake();

export type Shown = {
  item: FileItem;
  /** The original's size. */
  size: Size;
  /** Only when it was made with the settings as they are now. */
  result: ImageResult | undefined;
};

/** Shared by every tool on the server's image pipeline: live preview, then download one or all. */
export function ImageTool({
  options,
  settings,
  picture,
}: {
  options: Settings;
  settings: ReactNode;
  /** Draws the stage for tools that can show the change before the server has made it. */
  picture?: (shown: Shown) => ReactNode;
}) {
  const items = useFiles((s) => s.image);
  const current = items[0];
  const size = useSize(current);
  const settled = useDebounced(options, 350);
  const { data, error, isFetching, isPlaceholderData } = useQuery(
    imageQuery(current, settled),
  );
  const fresh =
    !isPlaceholderData && JSON.stringify(settled) === JSON.stringify(options);
  const save = useSave(items, options);

  return (
    <Workbench
      settings={
        <>
          {settings}
          {items.length > 1 && <BatchResults items={items} options={options} />}
        </>
      }
      action={
        <>
          <Notice error={save.error ?? error} />
          {data && current && (
            <Outcome
              before={current.file}
              result={data}
              toTarget={!!settled.targetKb}
            />
          )}
          <RunButton
            busy={save.isPending}
            disabled={!items.length || (items.length === 1 && !data)}
            onClick={() => save.mutate()}
          >
            <Download />
            {items.length > 1
              ? `Download ${plural(items.length, "picture")}`
              : "Download"}
          </RunButton>
          <PrivacyLine />
        </>
      }
    >
      <DropZone intake={intake}>
        <FileStrip intake={intake} />
        <Stage>
          {current &&
            size &&
            (picture ? (
              picture({ item: current, size, result: fresh ? data : undefined })
            ) : (
              <Before
                item={current}
                size={size}
                result={data}
                busy={isFetching}
              />
            ))}
        </Stage>
      </DropZone>
    </Workbench>
  );
}

export const PrivacyLine = () => (
  <p className="text-center text-[13px] text-muted">
    Location and camera details are left out.
  </p>
);

/** Makes what isn't made yet, one by one. A picture that fails doesn't stop the others. */
function useSave(items: FileItem[], options: Settings) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const files: File[] = [];
      let failed: unknown;
      for (const item of items)
        try {
          const made = await client.ensureQueryData(imageQuery(item, options));
          files.push(made.file);
        } catch (error) {
          failed = error;
        }
      if (!files.length) throw failed;
      if (failed)
        toast.error(
          `${plural(items.length - files.length, "picture")} couldn't be made`,
        );
      download(
        files.length === 1 ? files[0]! : await zip(files, "pictures.zip"),
      );
    },
  });
}

function Outcome({
  before,
  result,
  toTarget,
}: {
  before: File;
  result: ImageResult;
  toTarget: boolean;
}) {
  const { file, meta } = result;
  const change = 1 - file.size / before.size;
  return (
    <div className="grid gap-1.5">
      <p className="flex items-baseline justify-between gap-3 font-mono text-sm tabular-nums">
        <span className="text-muted">
          {formatBytes(before.size)} →{" "}
          <b className="text-fg">{formatBytes(file.size)}</b>
        </span>
        <span className={change > 0 ? "text-accent" : "text-muted"}>
          {change > 0 ? "−" : "+"}
          {Math.abs(Math.round(change * 100))}%
        </span>
      </p>
      {meta.missedTarget && (
        <p role="status" className="text-[13px] leading-snug text-danger">
          That size can't be reached. The smallest we got is{" "}
          {formatBytes(file.size)}, at {meta.width} × {meta.height}.
        </p>
      )}
      {toTarget && !meta.missedTarget && meta.width < meta.from.width && (
        <p className="text-[13px] leading-snug text-muted">
          To fit, it was also scaled down to {meta.width} × {meta.height}.
        </p>
      )}
      {meta.whitened && (
        <p className="text-[13px] leading-snug text-muted">
          JPEG has no transparency, so clear parts are white now.
        </p>
      )}
    </div>
  );
}

const Before = ({
  item,
  size,
  result,
  busy,
}: Omit<Shown, "result"> & {
  result: ImageResult | undefined;
  busy: boolean;
}) => {
  if (!result)
    return (
      <Artboard
        className={cn(busy && "opacity-70")}
        label={busy ? "Working…" : `${size.width} × ${size.height}`}
      >
        <img
          src={blobUrl(item.file)}
          alt={item.file.name}
          className="checker"
          style={{ width: fitWidth(size.width, size.height) }}
        />
      </Artboard>
    );
  const { width, height, format } = result.meta;
  return (
    <Artboard
      className={cn("transition-opacity", busy && "opacity-70")}
      label={`${width} × ${height} · ${format.toUpperCase()}`}
    >
      <Compare
        before={item.file}
        after={<img src={blobUrl(result.file)} alt="After" />}
        width={size.width}
        height={size.height}
      />
    </Artboard>
  );
};
