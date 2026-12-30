import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { useQueries } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { pdfIntake } from "@/components/pdf/file-bar";
import { MergeBoard } from "@/components/pdf/merge-board";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { isLockedError, pdfInfoQuery } from "@/components/pdf/pdf-query";
import { ToolFrame } from "@/components/pdf/pdf-tool";
import { AddFiles } from "@/components/workbench/drop-zone";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const { options: schema, maxFiles } = PDF_TOOLS.merge;
const intake = pdfIntake(maxFiles);

function MergePage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const job = usePdfJob("merge", values, { many: true });
  const infos = useQueries({ queries: job.items.map(pdfInfoQuery) });
  const total = infos.reduce(
    (sum, { data }) => sum + (data?.pages.length ?? 0),
    0,
  );
  const isLocked = infos.some(({ error }) => isLockedError(error));
  const count = job.items.length;
  return (
    <ToolFrame
      intake={intake}
      job={job}
      run={count > 1 ? `Merge ${plural(count, "PDF")}` : "Merge"}
      blocked={
        (count < 2 && "Add one more PDF to join.") ||
        (isLocked && "Open the locked files first.")
      }
      settings={
        <form.AppField name="bookmarks">
          {(f) => (
            <f.SwitchField
              label="Bookmark each file"
              hint="Jump to a file from the reader's side panel"
            />
          )}
        </form.AppField>
      }
    >
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <p className="font-mono text-[13px] text-muted tabular-nums">
          {plural(count, "file")} · {plural(total, "page")}
        </p>
        {count < maxFiles && <AddFiles intake={intake}>Add PDFs</AddFiles>}
      </div>
      <MergeBoard />
    </ToolFrame>
  );
}

export const Route = createFileRoute("/pdf/merge")({
  ...toolSearch(schema),
  head: toolHead("/pdf/merge"),
  component: MergePage,
});
