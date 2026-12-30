import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { imageIntake } from "@/components/image/image-intake";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { ToolFrame } from "@/components/pdf/pdf-tool";
import { PicturesBoard } from "@/components/pdf/pictures-board";
import { AddFiles } from "@/components/workbench/drop-zone";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const { options: schema, maxFiles } = PDF_TOOLS["images-to-pdf"];
const intake = imageIntake(maxFiles);

function ImagesToPdfPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const job = usePdfJob("images-to-pdf", values, { many: true, pool: "image" });
  const count = job.items.length;
  return (
    <ToolFrame
      intake={intake}
      job={job}
      run={count ? `Make a PDF of ${plural(count, "page")}` : "Make a PDF"}
      settings={
        <>
          <form.AppField name="page">
            {(f) => (
              <f.SegmentedField
                label="Page size"
                options={[
                  { value: "a4", label: "A4" },
                  { value: "letter", label: "Letter" },
                  { value: "fit", label: "As picture" },
                ]}
              />
            )}
          </form.AppField>
          {values.page !== "fit" && (
            <>
              <form.AppField name="orientation">
                {(f) => (
                  <f.SegmentedField
                    label="Page direction"
                    options={[
                      { value: "auto", label: "Auto" },
                      { value: "portrait", label: "Upright" },
                      { value: "landscape", label: "Sideways" },
                    ]}
                  />
                )}
              </form.AppField>
              <form.AppField name="fit">
                {(f) => (
                  <f.SegmentedField
                    label="Picture"
                    options={[
                      { value: "contain", label: "Show all of it" },
                      { value: "cover", label: "Fill the page" },
                    ]}
                  />
                )}
              </form.AppField>
            </>
          )}
          <form.AppField name="margin">
            {(f) => (
              <f.SliderField
                label="Margin"
                min={0}
                max={100}
                format={(n) => `${n} pt`}
              />
            )}
          </form.AppField>
        </>
      }
    >
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <p className="text-[13px] text-muted">Drag the pages into order.</p>
        {count < maxFiles && <AddFiles intake={intake}>Add pictures</AddFiles>}
      </div>
      <PicturesBoard options={values} />
    </ToolFrame>
  );
}

export const Route = createFileRoute("/pdf/images-to-pdf")({
  ...toolSearch(schema),
  head: toolHead("/pdf/images-to-pdf"),
  component: ImagesToPdfPage,
});
