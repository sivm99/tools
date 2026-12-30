import type { PdfOptions } from "$/lib/tools/pdf";
import { Pencil } from "lucide-react";

import { cn } from "@/lib/utils";

import type { Details } from "./details-query";
import { PageThumb } from "./page-thumb";
import { useCurrentPdf } from "./pdf-query";

type Editable = "title" | "author" | "subject" | "keywords";
const ROWS: { name: keyof Details; label: string; editable?: Editable }[] = [
  { name: "title", label: "Title", editable: "title" },
  { name: "author", label: "Author", editable: "author" },
  { name: "subject", label: "Subject", editable: "subject" },
  { name: "keywords", label: "Keywords", editable: "keywords" },
  { name: "creator", label: "Made with" },
  { name: "producer", label: "Saved by" },
];

/** The first page beside what the file says about itself: what stays, what changes, what goes. */
export function DetailsCard({
  now,
  next,
  onEdit,
}: {
  now: Details | undefined;
  next: PdfOptions<"metadata">;
  onEdit: (name: Editable, value: string) => void;
}) {
  const { item, pages } = useCurrentPdf();
  const page = pages[0];
  return (
    <div className="rise mx-auto grid w-full max-w-4xl items-start gap-8 px-1 py-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:my-auto">
      {item && page && (
        <div className="mx-auto w-40 sm:w-full">
          <PageThumb item={item} page={0} size={page} px={700} />
        </div>
      )}
      <dl className="min-w-0">
        {ROWS.map(({ name, label, editable }) => {
          const old = now?.[name] ?? "";
          const fresh = editable ? next[editable].trim() : "";
          const isGone = !!old && (next.strip || (!!fresh && fresh !== old));
          return (
            <div
              key={name}
              className="grid min-h-16 grid-cols-[6rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b py-2.5"
            >
              <dt className="font-mono text-xs text-muted">{label}</dt>
              <dd className="min-w-0 text-[15px] wrap-anywhere">
                {old && (
                  <span
                    className={cn("block", isGone && "text-muted line-through")}
                  >
                    {old}
                  </span>
                )}
                {fresh && fresh !== old && (
                  <span className="block font-medium text-accent">{fresh}</span>
                )}
                {!old && !fresh && (
                  <span className="text-muted">
                    {now ? "Not set" : "Reading…"}
                  </span>
                )}
              </dd>
              {editable && old && !fresh && (
                <button
                  type="button"
                  aria-label={`Edit the ${label.toLowerCase()}`}
                  onClick={() => onEdit(editable, old)}
                  className="grid size-10 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-fg"
                >
                  <Pencil className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
