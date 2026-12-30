import { zSide } from "$/lib/tools/image";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Link2, Link2Off } from "lucide-react";
import { z } from "zod";

import { Help } from "@/components/help/help";
import { ImageTool } from "@/components/image/image-tool";
import { type Size, useSize } from "@/components/image/picture";
import { ResizeFrame } from "@/components/image/resize-frame";
import { outputSize } from "@/components/image/resize-math";
import { Presets } from "@/components/image/resize-presets";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { useFiles } from "@/stores/files-store";

const zResize = z.object({
  by: z.enum(["pixels", "percent"]).default("pixels"),
  width: zSide.default(0),
  height: zSide.default(0),
  percent: z.number().int().min(1).max(400).default(50),
  lock: z.boolean().default(true),
  fit: z.enum(["inside", "fill"]).default("inside"),
  enlarge: z.boolean().default(false),
});
const QUALITY = 90;

const shape = ({ width, height }: Size) => width / height;

function ResizePage() {
  const form = useToolForm(zResize);
  const values = useSelector(form.store, (s) => s.values);
  const { by, width, height, percent, lock, fit } = values;
  const from = useSize(useFiles((s) => s.image[0]));
  const exact = width > 0 && height > 0 && fit === "fill";
  const enlarge = values.enlarge || exact;
  const byPercent = by === "percent";

  const target = (size: Size) =>
    byPercent
      ? outputSize(size, {
          width: Math.max(1, Math.round((size.width * percent) / 100)),
          height: 0,
          fit,
          enlarge: true,
        })
      : outputSize(size, { width, height, fit, enlarge });
  const to = from && target(from);
  const otherShape =
    from &&
    width > 0 &&
    height > 0 &&
    Math.abs(width / height / shape(from) - 1) > 0.01;

  const setSize = (size: Size, how: "inside" | "fill") => {
    form.setFieldValue("by", "pixels");
    form.setFieldValue("width", size.width);
    form.setFieldValue("height", size.height);
    form.setFieldValue("fit", how);
  };
  const toggleLock = () => {
    form.setFieldValue("lock", !lock);
    if (lock) {
      if (to) setSize(to, "fill");
    } else form.setFieldValue("height", 0);
  };

  return (
    <ImageTool
      options={
        byPercent
          ? { percent, quality: QUALITY }
          : { width, height, fit, enlarge, quality: QUALITY }
      }
      picture={({ item, size, result }) => (
        <ResizeFrame
          file={item.file}
          made={result?.file}
          from={size}
          to={target(size)}
          locked={lock || byPercent}
          enlarge={enlarge || byPercent}
          onResize={(next) => {
            if (byPercent) {
              const scaled = Math.round((next.width / size.width) * 100);
              form.setFieldValue("percent", Math.min(400, Math.max(1, scaled)));
            } else if (lock)
              setSize({ width: next.width, height: 0 }, "inside");
            else setSize(next, "fill");
          }}
        />
      )}
      settings={
        <>
          <form.AppField name="by">
            {(f) => (
              <f.SegmentedField
                label="Resize by"
                options={[
                  { value: "pixels", label: "Pixels" },
                  { value: "percent", label: "Percent" },
                ]}
              />
            )}
          </form.AppField>
          {byPercent ? (
            <form.AppField name="percent">
              {(f) => (
                <f.SliderField
                  label="Size"
                  min={5}
                  max={200}
                  step={5}
                  format={(value) => `${value}%`}
                />
              )}
            </form.AppField>
          ) : (
            <>
              <div className="grid grid-cols-[1fr_44px_1fr] items-end gap-2">
                <form.AppField
                  name="width"
                  listeners={{
                    onChange: ({ value }) => {
                      if (form.getFieldValue("lock") && value)
                        form.setFieldValue("height", 0);
                    },
                  }}
                >
                  {(f) => (
                    <f.NumberField
                      label="Width"
                      unit="px"
                      placeholder={to ? String(to.width) : "auto"}
                    />
                  )}
                </form.AppField>
                <div className="grid justify-items-center gap-1.5">
                  <Help
                    topic="/image/resize#lock"
                    label="Keep the proportions"
                  />
                  <button
                    type="button"
                    aria-pressed={lock}
                    aria-label="Keep the proportions"
                    title="Keep the proportions"
                    onClick={toggleLock}
                    className="grid size-11 place-items-center rounded-control border text-muted hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent [&_svg]:size-[18px]"
                  >
                    {lock ? <Link2 /> : <Link2Off />}
                  </button>
                </div>
                <form.AppField
                  name="height"
                  listeners={{
                    onChange: ({ value }) => {
                      if (form.getFieldValue("lock") && value)
                        form.setFieldValue("width", 0);
                    },
                  }}
                >
                  {(f) => (
                    <f.NumberField
                      label="Height"
                      unit="px"
                      placeholder={to ? String(to.height) : "auto"}
                    />
                  )}
                </form.AppField>
              </div>
              {width > 0 && height > 0 && (
                <form.AppField name="fit">
                  {(f) => (
                    <f.SegmentedField
                      label="If the shape is different"
                      options={[
                        { value: "inside", label: "Fit inside" },
                        { value: "fill", label: "Stretch" },
                      ]}
                    />
                  )}
                </form.AppField>
              )}
              {otherShape && (
                <p className="-mt-2 text-[13px] leading-snug text-muted">
                  Your picture has another shape.{" "}
                  <Link
                    to="/image/crop"
                    search={{ ratio: "own", rw: width, rh: height, width }}
                    className="font-medium text-accent underline underline-offset-2"
                  >
                    Crop it to exactly {width} × {height}
                  </Link>
                  .
                </p>
              )}
              <Presets
                width={width}
                height={height}
                onPick={(size) => {
                  form.setFieldValue("lock", false);
                  setSize(size, "inside");
                }}
              />
              {!exact && (
                <form.AppField name="enlarge">
                  {(f) => (
                    <f.SwitchField
                      label="Enlarge small pictures"
                      hint="They get bigger, not sharper."
                    />
                  )}
                </form.AppField>
              )}
            </>
          )}
        </>
      }
    />
  );
}

export const Route = createFileRoute("/image/resize")({
  ...toolSearch(zResize),
  head: toolHead("/image/resize"),
  component: ResizePage,
});
