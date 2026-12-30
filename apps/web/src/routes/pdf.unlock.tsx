import { PDF_TOOLS } from "$/lib/tools/pdf";
import { createFileRoute } from "@tanstack/react-router";

import { CoverStage } from "@/components/pdf/page-stage";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

const schema = PDF_TOOLS.unlock.options;

function UnlockPage() {
  const { item, info } = useCurrentPdf();
  const job = usePdfJob("unlock", {});
  const hadPassword = !!item?.password;
  return (
    <PdfTool
      job={job}
      run="Remove the password"
      note="No password"
      settings={
        <p className="text-[15px] leading-relaxed text-muted">
          {info && !hadPassword
            ? "This PDF opens without a password. If printing or copying is blocked in it, unlocking takes that away too."
            : "You need to know the password: this tool takes it off, it doesn't guess it. You get a copy that opens for anyone."}
        </p>
      }
    >
      <CoverStage
        label={
          job.result
            ? "Opens for anyone"
            : hadPassword
              ? "Password accepted"
              : "Opens without a password"
        }
      />
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/unlock")({
  ...toolSearch(schema),
  head: toolHead("/pdf/unlock"),
  component: UnlockPage,
});
