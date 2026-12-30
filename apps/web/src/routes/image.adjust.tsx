import { zImageOptions } from "$/lib/tools/image";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { AdjustedPicture } from "@/components/image/adjusted-picture";
import { ImageTool } from "@/components/image/image-tool";
import { Button } from "@/components/ui/button";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

const zAdjust = zImageOptions.pick({ brightness: true, saturation: true });

const LOOKS = [
  { name: "Original", brightness: 1, saturation: 1 },
  { name: "Black & white", brightness: 1, saturation: 0 },
  { name: "Vivid", brightness: 1.05, saturation: 1.4 },
  { name: "Faded", brightness: 1.1, saturation: 0.6 },
];
const percent = (value: number) => `${Math.round(value * 100)}%`;

function AdjustPage() {
  const form = useToolForm(zAdjust);
  const values = useSelector(form.store, (s) => s.values);
  return (
    <ImageTool
      options={{ ...values, quality: 92 }}
      picture={(shown) => <AdjustedPicture {...shown} {...values} />}
      settings={
        <>
          <div className="grid grid-cols-2 gap-2">
            {LOOKS.map(({ name, brightness, saturation }) => (
              <Button
                key={name}
                className="px-2 text-sm aria-pressed:border-accent aria-pressed:bg-accent-soft"
                aria-pressed={
                  values.brightness === brightness &&
                  values.saturation === saturation
                }
                onClick={() => {
                  form.setFieldValue("brightness", brightness);
                  form.setFieldValue("saturation", saturation);
                }}
              >
                {name}
              </Button>
            ))}
          </div>
          <form.AppField name="brightness">
            {(f) => (
              <f.SliderField
                label="Brightness"
                min={0.2}
                max={2}
                step={0.05}
                format={percent}
              />
            )}
          </form.AppField>
          <form.AppField name="saturation">
            {(f) => (
              <f.SliderField
                label="Saturation"
                min={0}
                max={3}
                step={0.05}
                format={percent}
              />
            )}
          </form.AppField>
        </>
      }
    />
  );
}

export const Route = createFileRoute("/image/adjust")({
  ...toolSearch(zAdjust),
  head: toolHead("/image/adjust"),
  component: AdjustPage,
});
