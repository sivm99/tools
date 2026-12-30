import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import {
  type CompressMeta,
  CompressStage,
} from "@/components/pdf/compress-stage";
import { CoverStage } from "@/components/pdf/page-stage";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { PresetPicker } from "@/components/pdf/preset-picker";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { formatBytes } from "@/lib/utils";

const schema = PDF_TOOLS.compress.options;

function CompressPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { item } = useCurrentPdf();
  const job = usePdfJob<CompressMeta>("compress", values);
  return (
    <PdfTool
      job={job}
      run="Make it smaller"
      settings={
        <>
          <PresetPicker
            value={values}
            onPick={({ dpi, quality }) => {
              form.setFieldValue("dpi", dpi);
              form.setFieldValue("quality", quality);
            }}
          />
          <form.AppField name="dpi">
            {(f) => (
              <f.SliderField
                label="Picture sharpness"
                min={50}
                max={300}
                format={(n) => `${n} dpi`}
              />
            )}
          </form.AppField>
          <form.AppField name="quality">
            {(f) => <f.SliderField label="Picture quality" min={20} max={95} />}
          </form.AppField>
          <form.AppField name="grayscale">
            {(f) => (
              <f.SwitchField
                label="Black and white"
                hint="Turns pictures grey"
              />
            )}
          </form.AppField>
        </>
      }
    >
      {job.result ? (
        <CompressStage result={job.result} />
      ) : (
        <CoverStage label={item && formatBytes(item.file.size)} />
      )}
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/compress")({
  ...toolSearch(schema),
  head: toolHead("/pdf/compress"),
  component: CompressPage,
});
