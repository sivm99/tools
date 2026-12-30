import { useQueries } from "@tanstack/react-query";

import { blobUrl, formatBytes } from "@/lib/utils";
import { type FileItem, useFiles } from "@/stores/files-store";

import { imageQuery, type Settings } from "./image-query";

const sum = (sizes: number[]) => sizes.reduce((a, b) => a + b, 0);

/** Every picture with its result, filled in as they are made. */
export function BatchResults({
  items,
  options,
}: {
  items: FileItem[];
  options: Settings;
}) {
  const results = useQueries({
    queries: items.map((item) => ({
      ...imageQuery(item, options),
      enabled: false,
      placeholderData: undefined,
    })),
  });
  const done = items.flatMap((item, i) => {
    const file = results[i]?.data?.file;
    return file ? [{ from: item.file.size, to: file.size }] : [];
  });
  return (
    <section aria-label="Results" className="grid gap-1.5">
      <h2 className="flex items-baseline justify-between text-sm font-medium">
        Pictures
        <output className="font-mono text-[13px] font-normal text-muted tabular-nums">
          {done.length} of {items.length} ready
        </output>
      </h2>
      <ul className="max-h-56 overflow-y-auto rounded-control border bg-bg">
        {items.map((item, i) => {
          const { data, error, fetchStatus } = results[i]!;
          return (
            <li key={item.id} className="border-b last:border-b-0">
              <button
                type="button"
                onClick={() => useFiles.getState().move("image", item.id, 0)}
                className="flex min-h-11 w-full items-center gap-2.5 px-2 py-1 text-left hover:bg-surface-2"
              >
                <img
                  src={blobUrl(item.file)}
                  alt=""
                  className="size-8 shrink-0 rounded-md object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">
                    {item.file.name}
                  </span>
                  {(error || data?.meta.missedTarget) && (
                    <span className="block text-xs text-danger">
                      {error?.message ?? "Still over the size you asked for"}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                  {data
                    ? `${formatBytes(item.file.size)} → ${formatBytes(data.file.size)}`
                    : fetchStatus === "fetching"
                      ? "Working…"
                      : formatBytes(item.file.size)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {done.length > 1 && (
        <p className="flex justify-between font-mono text-[13px] tabular-nums">
          <span className="text-muted">Total</span>
          <span>
            {formatBytes(sum(done.map((d) => d.from)))} →{" "}
            {formatBytes(sum(done.map((d) => d.to)))}
          </span>
        </p>
      )}
    </section>
  );
}
