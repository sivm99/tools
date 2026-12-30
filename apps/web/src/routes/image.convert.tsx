import { zImageOptions } from "$/lib/tools/image";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { FormatCards } from "@/components/image/format-cards";
import { ImageTool } from "@/components/image/image-tool";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

const zConvert = z.object({
  format: z.enum(["webp", "jpeg", "png"]).default("webp"),
  ...zImageOptions.pick({ lossless: true }).shape,
  quality: zImageOptions.shape.quality.removeDefault().default(85),
  colors: z.literal([0, 256, 64, 16]).default(0),
});

function ConvertPage() {
  const form = useToolForm(zConvert);
  const { format, lossless, quality, colors } = useSelector(
    form.store,
    (s) => s.values,
  );
  const lossy = format === "jpeg" || (format === "webp" && !lossless);
  return (
    <ImageTool
      options={{
        format,
        ...(lossy && { quality }),
        ...(format === "webp" && { lossless }),
        ...(format === "png" && { colors }),
      }}
      settings={
        <>
          <form.AppField name="format">{() => <FormatCards />}</form.AppField>
          {lossy && (
            <form.AppField name="quality">
              {(f) => <f.SliderField label="Quality" min={10} max={100} />}
            </form.AppField>
          )}
          {format === "webp" && (
            <form.AppField name="lossless">
              {(f) => (
                <f.SwitchField
                  label="Lossless"
                  hint="Every pixel stays the same. Best for drawings; photos get large."
                />
              )}
            </form.AppField>
          )}
          {format === "png" && (
            <form.AppField name="colors">
              {(f) => (
                <f.SegmentedField
                  label="Colours"
                  options={[
                    { value: 0, label: "All" },
                    { value: 256, label: "256" },
                    { value: 64, label: "64" },
                    { value: 16, label: "16" },
                  ]}
                />
              )}
            </form.AppField>
          )}
        </>
      }
    />
  );
}

export const Route = createFileRoute("/image/convert")({
  ...toolSearch(zConvert),
  head: toolHead("/image/convert"),
  component: ConvertPage,
});
