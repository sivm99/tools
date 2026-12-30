import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { PageGrid } from "@/components/pdf/page-grid";
import { usePdfJob } from "@/components/pdf/pdf-job";
import {
  asItem,
  isLockedError,
  pdfInfoQuery,
  useCurrentPdf,
} from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { TornPage } from "@/components/pdf/torn-page";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS.repair.options;
const NONE = new Set<number>();

function RepairPage() {
  const { item, pages, error } = useCurrentPdf();
  const job = usePdfJob<{ pages: number; wasBroken: boolean; lost: number }>(
    "repair",
    {},
  );
  const fixed = job.result && asItem(job.result.file);
  const { data } = useQuery(pdfInfoQuery(fixed));
  const shown = fixed && data ? { item: fixed, pages: data.pages } : null;
  const isBroken = !!error && !isLockedError(error);
  return (
    <PdfTool
      job={job}
      run="Repair it"
      showsBroken
      note={job.result?.meta.wasBroken ? "Repaired" : "Nothing was broken"}
      settings={
        <p className="text-[15px] leading-relaxed text-muted">
          Looks for every page that is still in the file and writes a clean PDF
          around them. Pages that were cut off, such as by a stopped download,
          can't come back.
        </p>
      }
    >
      {job.result && (
        <h2 className="rise px-1 pb-3 font-display text-2xl font-semibold tracking-tight">
          {job.result.meta.wasBroken
            ? `${plural(job.result.meta.pages - job.result.meta.lost, "page")} saved`
            : "This PDF was fine. We tidied it up."}
        </h2>
      )}
      {!!job.result?.meta.lost && (
        <p className="px-1 pb-3 text-[15px] text-muted">
          {plural(job.result.meta.lost, "page")} couldn't be read and will look
          empty. Their contents aren't in the file any more.
        </p>
      )}
      {isBroken && !shown && <TornPage />}
      {(shown || (item && !isBroken)) && (
        <PageGrid {...(shown ?? { item: item!, pages })} picked={NONE} />
      )}
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/repair")({
  ...toolSearch(schema),
  head: toolHead("/pdf/repair"),
  component: RepairPage,
});
