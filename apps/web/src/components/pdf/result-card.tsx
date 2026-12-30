import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Meta, ToolResult } from "@/lib/api";
import { findTool } from "@/lib/catalog";
import { download, formatBytes, plural } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

const NEXT = [
  "/pdf/compress",
  "/pdf/protect",
  "/pdf/organize",
  "/pdf/page-numbers",
] as const;

const count = (value: unknown, word: string) =>
  typeof value === "number" ? plural(value, word) : null;

/** What came out: its size, a big download button, and the tools that could take it further. */
export function ResultCard({
  result: { file, meta: facts },
  before,
  tool,
  note,
}: {
  result: ToolResult<unknown>;
  before: number;
  /** The path it came from, left out of the next steps. */
  tool: string;
  note?: string;
}) {
  const navigate = useNavigate();
  const canGoOn = file.type === "application/pdf" && tool !== "/pdf/protect";
  const meta = facts as Meta;
  const details = [note, count(meta.files, "file"), count(meta.pages, "page")];
  return (
    <div role="status" className="rise grid gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium" title={file.name}>
          {file.name}
        </p>
        <p className="mt-0.5 flex flex-wrap justify-between gap-x-3 font-mono text-[13px] text-muted tabular-nums">
          <span>
            {formatBytes(before)} →{" "}
            <b className="text-fg">{formatBytes(file.size)}</b>
          </span>
          <span>{details.filter(Boolean).slice(0, 2).join(" · ")}</span>
        </p>
      </div>
      <Button
        look="primary"
        className="min-h-12 w-full"
        onClick={() => download(file)}
      >
        <Download />
        Download
      </Button>
      {canGoOn && (
        <nav
          aria-label="Do more with it"
          className="-mx-1 flex items-center gap-1 overflow-x-auto px-1"
        >
          {NEXT.filter((path) => path !== tool)
            .slice(0, 3)
            .map((path) => (
              <button
                key={path}
                type="button"
                onClick={() => {
                  useFiles.getState().replace("pdf", [file]);
                  void navigate({ to: path as "/" });
                }}
                className="flex min-h-10 flex-1 items-center justify-center gap-1 rounded-control px-2 text-[13px] whitespace-nowrap text-muted hover:bg-surface-2 hover:text-fg"
              >
                {findTool(path)?.name.replace(" PDF", "")}
                <ArrowRight className="size-3.5 text-accent" aria-hidden />
              </button>
            ))}
        </nav>
      )}
    </div>
  );
}
