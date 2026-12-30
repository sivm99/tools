import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { SheetBoard } from "@/components/pdf/sheet-board";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS["n-up"].options;

function NUpPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { item, pages, total } = useCurrentPdf();
  const job = usePdfJob("n-up", values);
  const sheets = Math.ceil(total / values.perSheet);
  return (
    <PdfTool
      job={job}
      run={total ? `Make ${plural(sheets, "sheet")}` : "Make sheets"}
      settings={
        <>
          <form.AppField name="perSheet">
            {(f) => (
              <f.SegmentedField
                label="Pages on a sheet"
                options={[2, 4, 6, 9].map((value) => ({ value, label: value }))}
              />
            )}
          </form.AppField>
          <form.AppField name="page">
            {(f) => (
              <f.SegmentedField
                label="Paper"
                options={[
                  { value: "a4", label: "A4" },
                  { value: "letter", label: "Letter" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="gap">
            {(f) => (
              <f.SliderField
                label="Space between"
                min={0}
                max={40}
                format={(n) => `${n} pt`}
              />
            )}
          </form.AppField>
          <form.AppField name="border">
            {(f) => <f.SwitchField label="Line around each page" />}
          </form.AppField>
        </>
      }
    >
      {item && total > 0 && (
        <SheetBoard item={item} pages={pages} options={values} />
      )}
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/n-up")({
  ...toolSearch(schema),
  head: toolHead("/pdf/n-up"),
  component: NUpPage,
});
