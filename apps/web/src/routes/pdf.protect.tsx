import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";

import { useAppForm } from "@/components/forms/app-form";
import { CoverStage } from "@/components/pdf/page-stage";
import { PasswordStrength } from "@/components/pdf/password-strength";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { cn } from "@/lib/utils";

const schema = PDF_TOOLS.protect.options;

function ProtectPage() {
  const form = useToolForm(schema);
  const values = useSelector(form.store, (s) => s.values);
  // Apart from the tool's form, because that one lives in the URL.
  const secret = useAppForm({ defaultValues: { password: "", again: "" } });
  const { password, again } = useSelector(secret.store, (s) => s.values);
  const isReady = password !== "" && password === again;
  const job = usePdfJob("protect", values, {
    secrets: { newPassword: password },
  });
  return (
    <PdfTool
      job={job}
      run="Lock the PDF"
      note="Locked"
      blocked={
        !isReady &&
        (again && password !== again
          ? "The two passwords are different."
          : "Type a password twice.")
      }
      settings={
        <>
          <secret.AppField name="password">
            {(f) => <f.PasswordField label="Password" maxLength={127} />}
          </secret.AppField>
          <PasswordStrength password={password} />
          <secret.AppField name="again">
            {(f) => (
              <f.PasswordField
                label="Password again"
                maxLength={127}
                hint="Write it down: nobody can open the file without it, and we don't keep it."
              />
            )}
          </secret.AppField>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Readers may</legend>
            <form.AppField name="print">
              {(f) => <f.SwitchField label="Print it" />}
            </form.AppField>
            <form.AppField name="copy">
              {(f) => <f.SwitchField label="Copy text and pictures" />}
            </form.AppField>
            <form.AppField name="edit">
              {(f) => <f.SwitchField label="Change it and fill in forms" />}
            </form.AppField>
          </fieldset>
        </>
      }
    >
      <CoverStage
        label={isReady ? "Opens with your password" : "Anyone can open it"}
        className={cn(
          "transition-[filter] duration-500 [&>canvas]:transition-[filter] [&>canvas]:duration-500",
          isReady && "[&>canvas]:blur-xl",
        )}
      >
        {isReady && (
          <span className="rise absolute inset-0 grid place-items-center">
            <span className="grid size-20 place-items-center rounded-3xl bg-accent text-accent-ink">
              <LockKeyhole className="size-9" aria-hidden />
            </span>
          </span>
        )}
      </CoverStage>
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/protect")({
  ...toolSearch(schema),
  head: toolHead("/pdf/protect"),
  component: ProtectPage,
});
