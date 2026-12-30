import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { PageGrid } from "@/components/pdf/page-grid";
import { countChosen, pickedPages } from "@/components/pdf/page-spec";
import { PagesField } from "@/components/pdf/pages-field";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { type TextMeta, TextResult } from "@/components/pdf/text-result";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS["extract-text"].options;

function ExtractTextPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { item, pages, total } = useCurrentPdf();
  const picked = pickedPages(values.pages, total);
  const job = usePdfJob<TextMeta>("extract-text", values);
  return (
    <PdfTool
      job={job}
      run={
        total
          ? `Read ${plural(countChosen(picked, total), "page")}`
          : "Read the text"
      }
      settings={
        <form.AppField name="pages">{() => <PagesField />}</form.AppField>
      }
    >
      {job.result ? (
        <TextResult result={job.result} onBack={job.reset} />
      ) : (
        item && (
          <PageGrid
            item={item}
            pages={pages}
            picked={picked}
            onPick={(next) => form.setFieldValue("pages", next)}
          />
        )
      )}
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/extract-text")({
  ...toolSearch(schema),
  head: toolHead("/pdf/extract-text"),
  component: ExtractTextPage,
});
