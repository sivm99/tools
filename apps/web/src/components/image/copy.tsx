import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export const copyText = (text: string, what: string) =>
  navigator.clipboard.writeText(text).then(
    () => toast.success(`${what} copied`),
    () => toast.error("The browser didn't allow copying. Select it by hand."),
  );

const SHOWN = 1500;

/** Text to take away. Long text is cut on screen, never in what is copied. */
export const CodeOutput = ({
  label,
  code,
}: {
  label: string;
  code: string;
}) => (
  <section aria-label={label} className="grid min-w-0 gap-2">
    <h2 className="text-sm font-medium">{label}</h2>
    <pre className="max-h-52 overflow-auto rounded-control border bg-bg p-3 font-mono text-[13px] leading-relaxed break-all whitespace-pre-wrap">
      {code.length > SHOWN ? `${code.slice(0, SHOWN)}…` : code}
    </pre>
    <Button onClick={() => void copyText(code, label)}>
      <Copy />
      Copy
    </Button>
  </section>
);
