import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import {
  countChosen,
  parseParts,
  pickedPages,
} from "@/components/pdf/page-spec";
import { PageStage } from "@/components/pdf/page-stage";
import { PagesField } from "@/components/pdf/pages-field";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { PositionField } from "@/components/pdf/position-field";
import { numberLabel, numberPicture } from "@/components/pdf/stamp";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS["page-numbers"].options;

function PageNumbersPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { total } = useCurrentPdf();
  const picked = pickedPages(values.pages, total);
  // The engine counts in the order the pages were typed.
  const order = [...new Set(parseParts(values.pages, total).parts.flat())];
  const count = countChosen(picked, total);
  const last = values.start + count - 1;
  const labelOf = (index: number) =>
    numberLabel(
      values.format,
      values.start + (picked.size ? order.indexOf(index) : index),
      last,
    );
  const job = usePdfJob("page-numbers", values);
  return (
    <PdfTool
      job={job}
      run={total ? `Number ${plural(count, "page")}` : "Add numbers"}
      settings={
        <>
          <form.AppField name="position">
            {() => <PositionField />}
          </form.AppField>
          <form.AppField name="format">
            {(f) => (
              <f.SegmentedField
                label="Written as"
                options={[
                  { value: "n", label: "1" },
                  { value: "n-of-total", label: "1 of 9" },
                  { value: "page-n", label: "Page 1" },
                ]}
              />
            )}
          </form.AppField>
          <form.AppField name="start">
            {(f) => (
              <f.NumberField
                label="First number"
                placeholder="0"
                maxLength={4}
              />
            )}
          </form.AppField>
          <form.AppField name="size">
            {(f) => (
              <f.SliderField
                label="Size"
                min={6}
                max={36}
                format={(n) => `${n} pt`}
              />
            )}
          </form.AppField>
          <form.AppField name="margin">
            {(f) => (
              <f.SliderField
                label="Distance from the edge"
                min={8}
                max={100}
                format={(n) => `${n} pt`}
              />
            )}
          </form.AppField>
          <form.AppField name="color">
            {(f) => <f.ColorField label="Colour" />}
          </form.AppField>
          <form.AppField name="pages">
            {() => <PagesField label="Pages to number" />}
          </form.AppField>
        </>
      }
    >
      <PageStage
        picked={values.pages}
        onPick={(next) => form.setFieldValue("pages", next)}
        overlay={(page, i) => (
          <img
            src={numberPicture(values, labelOf(i), page)}
            alt=""
            className="absolute inset-0 size-full"
          />
        )}
        label={(_, i) => `“${labelOf(i)}”`}
      />
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/page-numbers")({
  ...toolSearch(schema),
  head: toolHead("/pdf/page-numbers"),
  component: PageNumbersPage,
});
