import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Copy, Download } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { ToolResult } from "@/lib/api";
import { download, plural } from "@/lib/utils";

import { asItem } from "./pdf-query";

export type TextMeta = {
  pages: number;
  words: number;
  characters: number;
  scanned?: boolean;
};

/** The words of the PDF, page by page, ready to read, copy or save. */
export function TextResult({
  result: { file, meta },
  onBack,
}: {
  result: ToolResult<TextMeta>;
  onBack: () => void;
}) {
  const { data = "" } = useQuery({
    queryKey: ["text", asItem(file).id],
    queryFn: () => file.text(),
  });
  const copy = () =>
    navigator.clipboard.writeText(data.replaceAll("\f", "")).then(
      () => toast.success("Copied"),
      () => toast.error("Your browser blocked copying. Download it instead."),
    );
  return (
    <article className="rise flex flex-1 flex-col">
      <div className="sticky top-2 z-10 mb-4 flex flex-wrap items-center gap-2 self-start">
        <Button look="plain" onClick={onBack}>
          <ArrowLeft />
          Pages
        </Button>
        {!meta.scanned && (
          <Button look="plain" onClick={copy}>
            <Copy />
            Copy all
          </Button>
        )}
        <Button look="plain" onClick={() => download(file)}>
          <Download />
          .txt
        </Button>
        <span className="px-2 font-mono text-xs text-muted tabular-nums">
          {plural(meta.words, "word")}
        </span>
      </div>
      {meta.scanned && (
        <p className="mb-4 max-w-prose text-[15px]">
          <b className="font-semibold">These pages are pictures.</b> There is
          {meta.characters ? " almost" : ""} no text in them to take out. They
          were probably scanned.
        </p>
      )}
      <div className="mx-auto w-full max-w-[72ch] pb-10">
        {data.split("\f").map((text, i) => (
          <section key={i} className="border-t py-5 first:border-t-0">
            <h2 className="mb-2 font-mono text-xs text-accent">
              {i + 1} / {meta.pages}
            </h2>
            <p className="text-[16px] leading-relaxed wrap-anywhere whitespace-pre-wrap select-text">
              {text.trim() || <span className="text-muted">No text here.</span>}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
