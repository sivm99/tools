import { X } from "lucide-react";

import { AddFiles, type Intake } from "@/components/workbench/drop-zone";
import { cn, formatBytes, plural } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

import { useCurrentPdf } from "./pdf-query";

export const pdfIntake = (max = 1): Intake => ({
  pool: "pdf",
  accept: "application/pdf,.pdf",
  max,
  what: max === 1 ? "a PDF" : "PDFs",
});

/** The open file and what is known about it. Files left from merging wait here to be switched to. */
export function FileBar({ intake }: { intake: Intake }) {
  const items = useFiles((s) => s.pdf);
  const { total } = useCurrentPdf();
  const { move, remove } = useFiles.getState();
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 px-1">
      <div className="flex min-w-0 flex-1 basis-56 items-center gap-2 overflow-x-auto">
        {items.map((item, i) => (
          <span
            key={item.id}
            className={cn(
              "flex min-w-0 shrink-0 items-center",
              items.length === 1
                ? "shrink"
                : "rounded-control border bg-surface",
              items.length > 1 && i === 0 && "border-accent",
            )}
          >
            <button
              type="button"
              disabled={i === 0}
              onClick={() => move("pdf", item.id, 0)}
              className={cn(
                "min-h-11 min-w-0 text-left",
                items.length > 1 && "max-w-56 pl-3",
              )}
            >
              <span className="block truncate text-sm font-medium">
                {item.file.name}
              </span>
              <span className="block font-mono text-xs text-muted tabular-nums">
                {i === 0 && total > 0 && `${plural(total, "page")} · `}
                {formatBytes(item.file.size)}
              </span>
            </button>
            <button
              type="button"
              aria-label={`Remove ${item.file.name}`}
              onClick={() => remove("pdf", item.id)}
              className="grid size-10 shrink-0 place-items-center rounded-control text-muted hover:text-danger"
            >
              <X className="size-4" />
            </button>
          </span>
        ))}
      </div>
      <AddFiles intake={intake}>Change</AddFiles>
    </div>
  );
}
