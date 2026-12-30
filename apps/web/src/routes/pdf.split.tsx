import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";

import { parseParts } from "@/components/pdf/page-spec";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { SplitBoard } from "@/components/pdf/split-board";
import { cutAt, leaveOut, partsOf } from "@/components/pdf/split-model";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS.split.options;

function SplitPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { mode, ranges, every } = values;
  const { item, pages, total } = useCurrentPdf();
  const parts = partsOf(mode, ranges, every, total);
  const isByHand = mode === "ranges";
  const problem = isByHand && total ? parseParts(ranges, total).error : null;
  const job = usePdfJob("split", { ...values, every: Math.max(1, every) });
  const setRanges = (next: string) => form.setFieldValue("ranges", next);
  return (
    <PdfTool
      job={job}
      run={
        total && parts.length > 1
          ? `Make ${plural(parts.length, "file")}`
          : "Take these pages out"
      }
      blocked={
        problem ??
        (isByHand &&
          !ranges.trim() &&
          "Tap the scissors where you want to cut.")
      }
      settings={
        <>
          <form.AppField name="mode">
            {(f) => (
              <f.SegmentedField
                label="Cut"
                options={[
                  { value: "ranges", label: "By hand" },
                  { value: "every", label: "Every few" },
                  { value: "single", label: "Each page" },
                ]}
              />
            )}
          </form.AppField>
          {isByHand && (
            <form.AppField name="ranges">
              {(f) => (
                <f.TextField
                  mono
                  label="Pages in each file"
                  placeholder="1-3, 4-6"
                  hint="A comma starts a new file. Tap a page to leave it out."
                />
              )}
            </form.AppField>
          )}
          {mode === "every" && (
            <form.AppField name="every">
              {(f) => (
                <f.NumberField label="Pages in each file" placeholder="1" />
              )}
            </form.AppField>
          )}
        </>
      }
    >
      {item && (
        <SplitBoard
          item={item}
          pages={pages}
          parts={parts}
          onCut={
            isByHand
              ? (page) => setRanges(cutAt(ranges, page, total))
              : undefined
          }
          onLeaveOut={
            isByHand
              ? (page) => setRanges(leaveOut(ranges, page, total))
              : undefined
          }
        />
      )}
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/split")({
  ...toolSearch(schema),
  head: toolHead("/pdf/split"),
  component: SplitPage,
});
