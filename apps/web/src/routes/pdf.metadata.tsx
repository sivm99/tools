import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { DetailsCard } from "@/components/pdf/details-card";
import { detailsQuery } from "@/components/pdf/details-query";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { Notice } from "@/components/ui/notice";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

const schema = PDF_TOOLS.metadata.options;
const FIELDS = [
  { name: "title", label: "Title" },
  { name: "author", label: "Author" },
  { name: "subject", label: "Subject" },
  { name: "keywords", label: "Keywords" },
] as const;

function MetadataPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  const { item, isLocked, isPending } = useCurrentPdf();
  const { data, error } = useQuery(detailsQuery(item, !isLocked && !isPending));
  const job = usePdfJob("metadata", values);
  const isUnchanged =
    !values.strip && FIELDS.every(({ name }) => !values[name].trim());
  return (
    <PdfTool
      job={job}
      run={values.strip ? "Wipe and save" : "Save the details"}
      blocked={isUnchanged && "Change something first."}
      settings={
        <>
          {FIELDS.map(({ name, label }) => (
            <form.AppField key={name} name={name}>
              {(f) => (
                <f.TextField
                  label={label}
                  maxLength={name === "keywords" ? 600 : 300}
                  placeholder={
                    values.strip ? "Empty" : data?.[name] || "Not set"
                  }
                />
              )}
            </form.AppField>
          ))}
          <form.AppField name="strip">
            {(f) => (
              <f.SwitchField
                label="Wipe everything else"
                hint="Also the app, dates and hidden data"
              />
            )}
          </form.AppField>
        </>
      }
    >
      <Notice error={error} />
      <DetailsCard
        now={data}
        next={values}
        onEdit={(name, value) => form.setFieldValue(name, value)}
      />
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/metadata")({
  ...toolSearch(schema),
  head: toolHead("/pdf/metadata"),
  component: MetadataPage,
});
