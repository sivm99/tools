import { Link } from "@tanstack/react-router";
import { Download, X } from "lucide-react";

import { buttonClass } from "@/components/ui/button";
import { findTool } from "@/lib/catalog";
import type { Job } from "@/lib/offline/job";
import { removeJob } from "@/lib/offline/jobs-store";
import { useOnline } from "@/lib/offline/online";
import { download, formatBytes } from "@/lib/utils";

function describe({ state, error, result }: Job, online: boolean) {
  switch (state) {
    case "waiting":
      return online ? "Up next" : "Waiting for a connection";
    case "working":
      return "Working…";
    case "failed":
      return error;
    case "done":
      return `Ready, ${formatBytes(result?.size ?? 0)}`;
  }
}

export function JobRow({ job, kept }: { job: Job; kept: boolean }) {
  const online = useOnline();
  const tool = findTool(job.page.split("?")[0] ?? "");
  const file = job.result;
  return (
    <li className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{job.title}</p>
        <p className="text-[13px] leading-snug text-muted">
          {tool && (
            <>
              <Link
                to={job.page as "/"}
                className="underline underline-offset-2 hover:text-fg"
              >
                {tool.name}
              </Link>
              {" · "}
            </>
          )}
          <span className={job.state === "failed" ? "text-danger" : undefined}>
            {describe(job, online)}
          </span>
        </p>
        {kept && (
          <p className="text-[13px] text-muted">
            Keep this page open: it has a password.
          </p>
        )}
      </div>
      {file && (
        <button
          type="button"
          onClick={() => download(file)}
          aria-label={`Download ${file.name}`}
          title="Download"
          className={buttonClass("primary", "px-3")}
        >
          <Download />
        </button>
      )}
      <button
        type="button"
        onClick={() => void removeJob(job.id)}
        aria-label={`Remove ${job.title}`}
        title="Remove"
        className={buttonClass("ghost", "px-3")}
      >
        <X />
      </button>
    </li>
  );
}
