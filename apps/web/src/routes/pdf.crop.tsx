import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import {
  CropEditor,
  CropShade,
  type Margins,
} from "@/components/pdf/crop-editor";
import { countChosen, pickedPages } from "@/components/pdf/page-spec";
import { PageStage } from "@/components/pdf/page-stage";
import { PagesField } from "@/components/pdf/pages-field";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS.crop.options;
const SIDES = ["top", "bottom", "left", "right"] as const;
const NAMES = { top: "Top", bottom: "Bottom", left: "Left", right: "Right" };
const cm = (points: number) => ((points / 72) * 2.54).toFixed(1);

function CropPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { total } = useCurrentPdf();
  const count = countChosen(pickedPages(values.pages, total), total);
  const job = usePdfJob("crop", values);
  const setMargins = (next: Margins) => {
    for (const side of SIDES)
      if (next[side] !== form.state.values[side])
        form.setFieldValue(side, next[side]);
  };
  return (
    <PdfTool
      job={job}
      run={total ? `Crop ${plural(count, "page")}` : "Crop"}
      blocked={
        SIDES.every((side) => values[side] === 0) && "Drag the edges inwards."
      }
      settings={
        <>
          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-1">
            {SIDES.map((side) => (
              <form.AppField key={side} name={side}>
                {(f) => (
                  <f.SliderField
                    label={NAMES[side]}
                    min={0}
                    max={45}
                    format={(n) => `${n}%`}
                  />
                )}
              </form.AppField>
            ))}
          </div>
          <form.AppField name="pages">{() => <PagesField />}</form.AppField>
        </>
      }
    >
      <PageStage
        picked={values.pages}
        onPick={(next) => form.setFieldValue("pages", next)}
        overlay={() => <CropShade margins={values} />}
        editor={() => <CropEditor margins={values} onChange={setMargins} />}
        label={({ width, height }) =>
          `${cm(width * (1 - (values.left + values.right) / 100))} × ${cm(height * (1 - (values.top + values.bottom) / 100))} cm`
        }
      />
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/crop")({
  ...toolSearch(schema),
  head: toolHead("/pdf/crop"),
  component: CropPage,
});
