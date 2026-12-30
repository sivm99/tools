import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { countChosen, pickedPages } from "@/components/pdf/page-spec";
import { PageStage } from "@/components/pdf/page-stage";
import { PagesField } from "@/components/pdf/pages-field";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { canDraw, watermarkPicture } from "@/components/pdf/stamp";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS.watermark.options;

function WatermarkPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { total } = useCurrentPdf();
  const count = countChosen(pickedPages(values.pages, total), total);
  const job = usePdfJob("watermark", values);
  const isEmpty = !values.text.trim();
  const isForeign = !canDraw(values.text);
  return (
    <PdfTool
      job={job}
      run={total ? `Mark ${plural(count, "page")}` : "Add the watermark"}
      blocked={
        (isEmpty && "Type the words first.") ||
        (isForeign && "Only Latin letters, numbers and common signs work here.")
      }
      settings={
        <>
          <form.AppField name="text">
            {(f) => <f.TextField label="Words" maxLength={80} />}
          </form.AppField>
          <form.AppField name="layout">
            {(f) => (
              <f.SegmentedField
                label="Place"
                options={[
                  { value: "center", label: "Once" },
                  { value: "tile", label: "All over" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="size">
            {(f) => (
              <f.SliderField
                label="Size"
                min={8}
                max={200}
                format={(n) => `${n} pt`}
              />
            )}
          </form.AppField>
          <form.AppField name="angle">
            {(f) => (
              <f.SliderField
                label="Angle"
                min={-90}
                max={90}
                format={(n) => `${n}°`}
              />
            )}
          </form.AppField>
          <form.AppField name="opacity">
            {(f) => (
              <f.SliderField
                label="Strength"
                min={5}
                max={100}
                format={(n) => `${n}%`}
              />
            )}
          </form.AppField>
          <form.AppField name="color">
            {(f) => <f.ColorField label="Colour" />}
          </form.AppField>
          <form.AppField name="pages">{() => <PagesField />}</form.AppField>
        </>
      }
    >
      <PageStage
        picked={values.pages}
        onPick={(next) => form.setFieldValue("pages", next)}
        overlay={(page) =>
          !isEmpty && (
            <img
              src={watermarkPicture(values, page)}
              alt=""
              className="absolute inset-0 size-full"
            />
          )
        }
        label={(_, i) => `Page ${i + 1}`}
      />
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/watermark")({
  ...toolSearch(schema),
  head: toolHead("/pdf/watermark"),
  component: WatermarkPage,
});
