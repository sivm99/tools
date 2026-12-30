import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { PageGrid } from "@/components/pdf/page-grid";
import { countChosen, isChosen, pickedPages } from "@/components/pdf/page-spec";
import { PagesField } from "@/components/pdf/pages-field";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { pixelsAt } from "@/components/pdf/sheet-layout";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS["pdf-to-images"].options;

function PdfToImagesPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { item, pages, total } = useCurrentPdf();
  const picked = pickedPages(values.pages, total);
  const job = usePdfJob("pdf-to-images", values);
  return (
    <PdfTool
      job={job}
      run={
        total
          ? `Save ${plural(countChosen(picked, total), "picture")}`
          : "Save pictures"
      }
      settings={
        <>
          <form.AppField name="format">
            {(f) => (
              <f.SegmentedField
                label="Save as"
                options={[
                  { value: "png", label: "PNG" },
                  { value: "jpeg", label: "JPEG" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="dpi">
            {(f) => (
              <f.SliderField
                label="Sharpness"
                min={72}
                max={300}
                format={(n) => `${n} dpi`}
                hint="150 is good for screens, 300 for printing."
              />
            )}
          </form.AppField>
          {values.format === "jpeg" && (
            <form.AppField name="quality">
              {(f) => <f.SliderField label="Quality" min={20} max={100} />}
            </form.AppField>
          )}
          <form.AppField name="pages">{() => <PagesField />}</form.AppField>
        </>
      }
    >
      {item && (
        <PageGrid
          item={item}
          pages={pages}
          picked={picked}
          onPick={(next) => form.setFieldValue("pages", next)}
          label={(page, i) => {
            const { width, height } = pixelsAt(page, values.dpi);
            return isChosen(picked, i) ? `${width}×${height}` : i + 1;
          }}
        />
      )}
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/pdf-to-images")({
  ...toolSearch(schema),
  head: toolHead("/pdf/pdf-to-images"),
  component: PdfToImagesPage,
});
