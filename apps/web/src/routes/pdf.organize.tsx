import { PDF_TOOLS } from "$/lib/tools/pdf";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { OrganizeBoard } from "@/components/pdf/organize-board";
import { parseOrder, writeOrder } from "@/components/pdf/organize-model";
import { usePdfJob } from "@/components/pdf/pdf-job";
import { useCurrentPdf } from "@/components/pdf/pdf-query";
import { PdfTool } from "@/components/pdf/pdf-tool";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";
import { plural } from "@/lib/utils";

const schema = PDF_TOOLS.organize.options;
const SHORTCUTS = [
  ["Select up to here", "Shift click"],
  ["Move", "Alt ← →"],
  ["Turn", "R"],
  ["Delete", "Delete"],
  ["Undo", "⌘ Z"],
] as const;

function OrganizePage() {
  const form = useToolForm(schema);
  const saved = useSelector(form.store, (s) => s.values.pages);
  const { item, pages, total } = useCurrentPdf();
  // An order made for one file would quietly drop pages of the next one.
  const [owner, setOwner] = useState(item?.id);
  if (item && !owner) setOwner(item.id);
  const spec = !item || !owner || owner === item.id ? saved : "";
  const slots = parseOrder(spec, total);
  const order = total ? writeOrder(slots, total) : spec;
  const job = usePdfJob("organize", { pages: order });
  return (
    <PdfTool
      job={job}
      run={
        total ? `Save ${plural(slots.length, "page")}` : "Save the new order"
      }
      blocked={!order && "Move, turn or delete a page first."}
      settings={
        <div className="grid gap-3 text-[15px] leading-relaxed text-muted">
          <p>
            Drag a page to move it. Tap pages to select them, then turn, repeat
            or delete them together.
          </p>
          <dl className="hidden gap-1.5 text-[13px] pointer-fine:grid">
            {SHORTCUTS.map(([does, keys]) => (
              <div key={does} className="flex justify-between gap-3">
                <dt>{does}</dt>
                <dd className="font-mono text-xs text-fg">{keys}</dd>
              </div>
            ))}
          </dl>
        </div>
      }
    >
      <form.AppField name="pages">
        {(f) =>
          item &&
          total > 0 && (
            <OrganizeBoard
              key={item.id}
              item={item}
              pages={pages}
              value={order}
              onChange={(next) => {
                setOwner(item.id);
                f.handleChange(next);
              }}
            />
          )
        }
      </form.AppField>
    </PdfTool>
  );
}

export const Route = createFileRoute("/pdf/organize")({
  ...toolSearch(schema),
  head: toolHead("/pdf/organize"),
  component: OrganizePage,
});
