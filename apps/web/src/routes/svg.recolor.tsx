import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download } from "lucide-react";
import { useMemo } from "react";
import { z } from "zod";

import { copyText } from "@/components/image/copy";
import { Drawing } from "@/components/svg/drawing";
import { findColors, recolor, recolorer } from "@/components/svg/recolor";
import { svgFile, svgIntake, svgQuery } from "@/components/svg/svg-file";
import { SvgSheet } from "@/components/svg/svg-sheet";
import { Swatches } from "@/components/svg/swatches";
import { writeSvg } from "@/components/svg/xml";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { RunButton } from "@/components/workbench/run-button";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { download, plural } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

const zRecolor = z.object({
  swaps: z.string().max(4000).default(""),
  hue: z.number().int().min(-180).max(180).default(0),
  mono: z.boolean().default(false),
  tone: z
    .string()
    .regex(/^#[0-9a-f]{6}$/)
    .default("#6a42d6"),
});
const intake = svgIntake(1);

function RecolorPage() {
  const form = useToolForm(zRecolor);
  const { swaps, hue, mono, tone } = useSelector(form.store, (s) => s.values);
  const [current] = useFiles((s) => s.svg);
  const { data, error } = useQuery(svgQuery(current));
  const colors = useMemo(() => (data ? findColors(data.root) : []), [data]);
  const result = useMemo(() => {
    if (!data || !current) return null;
    const text = writeSvg(recolor(data.root, { swaps, hue, mono, tone }));
    return { text, file: svgFile(text, current.file.name) };
  }, [data, current, swaps, hue, mono, tone]);

  const startOver = () => {
    form.setFieldValue("swaps", "");
    form.setFieldValue("hue", 0);
    form.setFieldValue("mono", false);
  };

  return (
    <Workbench
      settings={
        <>
          {data && (
            <form.AppField name="swaps">
              {() => (
                <Swatches
                  colors={colors}
                  next={recolorer({ swaps, hue, mono, tone })}
                />
              )}
            </form.AppField>
          )}
          {data && !colors.length && (
            <p className="text-sm text-muted">
              No colours found. This drawing may only hold a picture.
            </p>
          )}
          <form.AppField name="mono">
            {(f) => (
              <f.SwitchField
                label="One colour"
                hint="Light stays light, dark stays dark."
              />
            )}
          </form.AppField>
          {mono ? (
            <form.AppField name="tone">
              {(f) => <f.ColorField label="Colour" />}
            </form.AppField>
          ) : (
            <form.AppField name="hue">
              {(f) => (
                <f.SliderField
                  label="Turn all colours"
                  min={-180}
                  max={180}
                  format={(n) => `${n}°`}
                />
              )}
            </form.AppField>
          )}
          {(swaps || hue !== 0 || mono) && (
            <Button look="ghost" onClick={startOver}>
              Start over
            </Button>
          )}
        </>
      }
      action={
        <>
          <Notice error={error} />
          <div className="flex gap-2">
            <RunButton
              busy={false}
              disabled={!result}
              onClick={() => result && download(result.file)}
            >
              <Download />
              Download
            </RunButton>
            <Button
              disabled={!result}
              onClick={() => result && void copyText(result.text, "Code")}
            >
              <Copy />
              Copy
            </Button>
          </div>
        </>
      }
    >
      <SvgSheet intake={intake}>
        <Stage>
          {data && result && (
            <Drawing
              file={result.file}
              size={data.size}
              label={plural(colors.length, "colour")}
            />
          )}
        </Stage>
      </SvgSheet>
    </Workbench>
  );
}

export const Route = createFileRoute("/svg/recolor")({
  ...toolSearch(zRecolor),
  head: toolHead("/svg/recolor"),
  component: RecolorPage,
});
