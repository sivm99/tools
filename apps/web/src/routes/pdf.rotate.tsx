import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { PageGrid } from "@/components/pdf/page-grid";
import { countChosen, pickedPages } from "@/components/pdf/page-spec";
import { PagesField } from "@/components/pdf/pages-field";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS.rotate.options;

function RotatePage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { item, pages, total } = useCurrentPdf();
  const picked = pickedPages(values.pages, total);
  const job = usePdfJob("rotate", values);
  return (
    <PdfTool
      job={job}
      run={
        total ? `Turn ${plural(countChosen(picked, total), "page")}` : "Turn"
      }
      settings={
        <>
          <form.AppField name="angle">
            {(f) => (
              <f.SegmentedField
                label="Turn"
                options={[
                  { value: 270, label: "↺ Left" },
                  { value: 180, label: "Over" },
                  { value: 90, label: "↻ Right" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="pages">{() => <PagesField />}</form.AppField>
        </>
      }
    >
      {item && (
        <PageGrid
          item={item}
          pages={pages}
          picked={picked}
          turn={values.angle === 270 ? -90 : values.angle}
          onPick={(next) => form.setFieldValue("pages", next)}
        />
      )}
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/rotate")({
  ...toolSearch(schema),
  head: toolHead("/pdf/rotate"),
  component: RotatePage,
});
