import { useSelector } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";

import { CropBox } from "@/components/image/crop-box";
import { cropFile, plan } from "@/components/image/crop-export";
import { inFractions, WHOLE, writeArea } from "@/components/image/crop-math";
import { ratioOf, RATIOS, zCrop } from "@/components/image/crop-ratios";
import { FileStrip } from "@/components/image/file-strip";
import { imageIntake } from "@/components/image/image-intake";
import { PrivacyLine } from "@/components/image/image-tool";
import { useSize } from "@/components/image/picture";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { DropZone } from "@/components/workbench/drop-zone";
import { RunButton } from "@/components/workbench/run-button";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { download, plural } from "@/lib/utils";
import { zip } from "@/lib/zip";
import { useFiles } from "@/stores/files-store";

const intake = imageIntake();
const ratios = RATIOS.map(({ value, label }) => ({ value, label }));

function CropPage() {
  const form = useToolForm(zCrop);
  const crop = useSelector(form.store, (s) => s.values);
  const items = useFiles((s) => s.image);
  const current = items[0];
  const size = useSize(current);
  const ratio = ratioOf(crop);
  const planned = size && plan(crop, size);
  const save = useMutation({
    mutationFn: async () => {
      const files: File[] = [];
      for (const { file } of items) files.push(await cropFile(file, crop));
      download(
        files.length === 1 ? files[0]! : await zip(files, "cropped.zip"),
      );
    },
  });
  const startOver = () => form.setFieldValue("box", WHOLE);

  return (
    <Workbench
      settings={
        <>
          {!crop.circle && (
            <form.AppField name="ratio" listeners={{ onChange: startOver }}>
              {(f) => (
                <f.SegmentedField label="Shape" options={ratios} columns={4} />
              )}
            </form.AppField>
          )}
          {!crop.circle && crop.ratio === "own" && (
            <div className="grid grid-cols-2 gap-2">
              <form.AppField name="rw" listeners={{ onChange: startOver }}>
                {(f) => <f.NumberField label="Wide" placeholder="any" />}
              </form.AppField>
              <form.AppField name="rh" listeners={{ onChange: startOver }}>
                {(f) => <f.NumberField label="High" placeholder="any" />}
              </form.AppField>
            </div>
          )}
          <form.AppField name="circle" listeners={{ onChange: startOver }}>
            {(f) => (
              <f.SwitchField
                label="Circle"
                hint="Saved as PNG with clear corners."
              />
            )}
          </form.AppField>
          <form.AppField name="width">
            {(f) => (
              <f.NumberField
                label="Save at width"
                unit="px"
                placeholder={planned ? String(planned.cut.width) : "auto"}
                hint={
                  planned
                    ? `The file will be ${planned.saved.width} × ${planned.saved.height}.`
                    : "Leave it empty to keep every pixel."
                }
              />
            )}
          </form.AppField>
          <Button
            look="ghost"
            disabled={crop.box === WHOLE}
            onClick={startOver}
          >
            Select everything
          </Button>
        </>
      }
      action={
        <>
          <Notice error={save.error} />
          <RunButton
            busy={save.isPending}
            disabled={!items.length}
            onClick={() => save.mutate()}
          >
            <Download />
            {items.length > 1
              ? `Crop ${plural(items.length, "picture")}`
              : "Crop and download"}
          </RunButton>
          {items.length > 1 ? (
            <p className="text-center text-[13px] text-muted">
              Every picture gets this same crop.
            </p>
          ) : (
            <PrivacyLine />
          )}
        </>
      }
    >
      <DropZone intake={intake}>
        <FileStrip intake={intake} />
        <Stage>
          {current && planned && (
            <CropBox
              file={current.file}
              size={size}
              area={planned.area}
              shape={ratio && inFractions(ratio, size)}
              circle={crop.circle}
              label={`${planned.cut.width} × ${planned.cut.height}`}
              onChange={(area) => form.setFieldValue("box", writeArea(area))}
            />
          )}
        </Stage>
      </DropZone>
    </Workbench>
  );
}

export const Route = createFileRoute("/image/crop")({
  ...toolSearch(zCrop),
  head: toolHead("/image/crop"),
  component: CropPage,
});
