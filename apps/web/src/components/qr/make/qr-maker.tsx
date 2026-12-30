import { Artboard, fitWidth, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { cn } from "@/lib/utils";

import { TYPE_INFO } from "../content/types";
import { tooLong } from "../draw/matrix";
import { SvgView } from "../draw/svg-view";
import { ContentFields } from "./content-fields";
import { DesignFields } from "./design-fields";
import { useQrForm } from "./form";
import { QrAction } from "./qr-action";
import { SaveFields } from "./save-fields";
import { TypePicker } from "./type-picker";
import { type Qr, useQr } from "./use-qr";

/** Longest side on the sheet at 100%. */
const SIDE = 460;

function OnStage({ qr: { values, text, drawing } }: { qr: Qr }) {
  if (!drawing)
    return <p className="max-w-60 text-center text-muted">{tooLong}</p>;
  const { root, width, height, matrix } = drawing;
  const scale = SIDE / Math.max(width, height);
  const sample = text === null;
  return (
    <Artboard
      className="max-sm:mb-11"
      label={
        sample
          ? TYPE_INFO[values.type].needs
          : `${matrix.size} × ${matrix.size} · version ${matrix.version}`
      }
    >
      <div
        className={cn(
          "transition-[width,opacity] duration-300 ease-out-quint",
          values.clear && "checker",
          sample && "opacity-30",
        )}
        style={{
          width: fitWidth(width * scale, height * scale, "58dvh"),
          aspectRatio: `${width} / ${height}`,
        }}
      >
        <SvgView
          live
          root={root}
          className="block size-full"
          label={
            sample ? "Sample code" : `QR code: ${TYPE_INFO[values.type].label}`
          }
        />
      </div>
    </Artboard>
  );
}

export function QrMaker() {
  const form = useQrForm();
  const qr = useQr(form);
  const { values } = qr;
  return (
    <Workbench
      settings={
        <>
          <form.AppField name="tab">
            {(f) => (
              <f.SegmentedField
                label="Settings"
                help={false}
                className="*:not-last:sr-only"
                options={[
                  { value: "content", label: "Content" },
                  { value: "design", label: "Design" },
                  { value: "save", label: "Save" },
                ]}
              />
            )}
          </form.AppField>
          {values.tab === "content" && (
            <ContentFields form={form} type={values.type} />
          )}
          {values.tab === "design" && (
            <DesignFields form={form} values={values} />
          )}
          {values.tab === "save" && <SaveFields form={form} qr={qr} />}
        </>
      }
      action={<QrAction qr={qr} />}
    >
      <TypePicker form={form} />
      <Stage>
        <OnStage qr={qr} />
      </Stage>
    </Workbench>
  );
}
