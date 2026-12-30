import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download } from "lucide-react";
import { z } from "zod";

import { copyText } from "@/components/image/copy";
import { CODE_KINDS } from "@/components/svg/code-kinds";
import { CodeView } from "@/components/svg/code-view";
import { Drawing } from "@/components/svg/drawing";
import { codeSourceQuery } from "@/components/svg/optimize-query";
import { svgIntake } from "@/components/svg/svg-file";
import { SvgSheet } from "@/components/svg/svg-sheet";
import { sizeLabel } from "@/components/svg/svg-size";
import { componentName, EXTENSIONS, toCode } from "@/components/svg/to-code";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { download } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

const zToCode = z.object({
  as: z.enum(CODE_KINDS).default("react"),
  name: z.string().max(60).default("Icon"),
  current: z.boolean().default(false),
  fluid: z.boolean().default(false),
  tidy: z.boolean().default(true),
  safe: z.boolean().default(true),
});
const intake = svgIntake(1);

function ToCodePage() {
  const form = useToolForm(zToCode);
  const options = useSelector(form.store, (s) => s.values);
  const [current] = useFiles((s) => s.svg);
  const { data, error } = useQuery(codeSourceQuery(current, options.tidy));
  const code = data && toCode(data.root, options);
  const title = `${componentName(options.name)}.${EXTENSIONS[options.as]}`;
  const isMarkup = ["react", "vue", "html"].includes(options.as);

  return (
    <Workbench
      settings={
        <>
          <form.AppField name="as">
            {(f) => (
              <f.SegmentedField
                label="Turn it into"
                columns={3}
                options={[
                  { value: "react", label: "React" },
                  { value: "vue", label: "Vue" },
                  { value: "html", label: "HTML" },
                  { value: "css", label: "CSS" },
                  { value: "mask", label: "Mask" },
                  { value: "uri", label: "Data URI" },
                ]}
              />
            )}
          </form.AppField>
          {options.as !== "uri" && options.as !== "html" && (
            <form.AppField name="name">
              {(f) => (
                <f.TextField
                  label="Name"
                  mono
                  maxLength={60}
                  spellCheck={false}
                />
              )}
            </form.AppField>
          )}
          {options.as === "mask" && (
            <p className="text-sm text-muted">
              Draws the shape in the colour of the text around it.
            </p>
          )}
          <div className="grid gap-1">
            {isMarkup && (
              <>
                <form.AppField name="current">
                  {(f) => (
                    <f.SwitchField
                      label="Main colour follows the text"
                      hint="The most used colour becomes currentColor."
                    />
                  )}
                </form.AppField>
                <form.AppField name="fluid">
                  {(f) => <f.SwitchField label="Drop width and height" />}
                </form.AppField>
              </>
            )}
            <form.AppField name="tidy">
              {(f) => (
                <f.SwitchField
                  label="Clean it first"
                  hint="Shorter numbers, nothing unused."
                />
              )}
            </form.AppField>
            <form.AppField name="safe">
              {(f) => (
                <f.SwitchField
                  label="Safe code"
                  hint="No scripts, and nothing loaded from elsewhere."
                />
              )}
            </form.AppField>
          </div>
        </>
      }
      action={
        <>
          <Notice error={error} />
          <div className="flex gap-2">
            <Button
              look="primary"
              className="flex-1"
              disabled={!code}
              onClick={() => code && void copyText(code, "Code")}
            >
              <Copy />
              Copy code
            </Button>
            <Button
              disabled={!code}
              aria-label={`Download ${title}`}
              onClick={() =>
                code &&
                download(new File([code], title, { type: "text/plain" }))
              }
            >
              <Download />
            </Button>
          </div>
        </>
      }
    >
      <SvgSheet intake={intake}>
        {current && data && code && (
          <>
            <Stage className="min-h-[34dvh] lg:min-h-[36dvh]">
              <Drawing
                file={current.file}
                size={data.size}
                label={sizeLabel(data.size)}
                tallest="26dvh"
              />
            </Stage>
            <CodeView code={code} title={title} wrap={!isMarkup} />
          </>
        )}
      </SvgSheet>
    </Workbench>
  );
}

export const Route = createFileRoute("/svg/to-code")({
  ...toolSearch(zToCode),
  head: toolHead("/svg/to-code"),
  component: ToCodePage,
});
