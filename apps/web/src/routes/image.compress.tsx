import { zImageOptions } from "$/lib/tools/image";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { ImageTool } from "@/components/image/image-tool";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

const zCompress = z.object({
  by: z.enum(["quality", "size"]).default("quality"),
  ...zImageOptions.pick({ quality: true, format: true }).shape,
  targetKb: z.number().int().min(5).max(20_000).default(100),
});

function CompressPage() {
  const form = useToolForm(zCompress);
  const { by, quality, format, targetKb } = useSelector(
    form.store,
    (s) => s.values,
  );
  return (
    <ImageTool
      options={
        by === "size" ? { format, quality: 92, targetKb } : { format, quality }
      }
      settings={
        <>
          <form.AppField name="by">
            {(f) => (
              <f.SegmentedField
                label="Make it smaller by"
                options={[
                  { value: "quality", label: "Quality" },
                  { value: "size", label: "Exact size" },
                ]}
              />
            )}
          </form.AppField>
          {by === "quality" ? (
            <form.AppField name="quality">
              {(f) => <f.SliderField label="Quality" min={10} max={100} />}
            </form.AppField>
          ) : (
            <form.AppField name="targetKb">
              {(f) => (
                <f.NumberField
                  label="At most"
                  unit="KB"
                  hint="Handy for forms that only take a photo under 50 or 100 KB."
                />
              )}
            </form.AppField>
          )}
          <form.AppField name="format">
            {(f) => (
              <f.SegmentedField
                label="Save as"
                options={[
                  { value: "keep", label: "Same" },
                  { value: "webp", label: "WebP" },
                  { value: "jpeg", label: "JPEG" },
                  { value: "png", label: "PNG" },
                ]}
              />
            )}
          </form.AppField>
        </>
      }
    />
  );
}

export const Route = createFileRoute("/image/compress")({
  ...toolSearch(zCompress),
  head: toolHead("/image/compress"),
  component: CompressPage,
});
