import { X } from "lucide-react";

import { AddFiles, type Intake } from "@/components/workbench/drop-zone";
import { blobUrl, cn } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

/** The loaded pictures. The first one is on the stage; tapping another brings it to the front. */
export function FileStrip({ intake }: { intake: Intake }) {
  const items = useFiles((s) => s[intake.pool]);
  const { move, remove } = useFiles.getState();
  return (
    <div className="flex items-center gap-2 overflow-x-auto px-1 py-2">
      {items.map((item, i) => (
        <span key={item.id} className="group/thumb relative shrink-0">
          <button
            type="button"
            onClick={() => move(intake.pool, item.id, 0)}
            aria-label={`Show ${item.file.name}`}
            aria-pressed={i === 0}
            className={cn(
              "checker block size-14 overflow-hidden rounded-control border",
              i === 0 && "outline-2 outline-offset-1 outline-accent",
            )}
          >
            <img
              src={blobUrl(item.file)}
              alt=""
              className="size-full object-cover"
            />
          </button>
          <button
            type="button"
            onClick={() => remove(intake.pool, item.id)}
            aria-label={`Remove ${item.file.name}`}
            className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full border bg-surface text-muted hover:text-danger pointer-fine:opacity-0 pointer-fine:group-hover/thumb:opacity-100 pointer-fine:focus-visible:opacity-100"
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      {(intake.max === 1 || items.length < intake.max) && (
        <AddFiles intake={intake}>
          {intake.max === 1 ? "Change" : "Add"}
        </AddFiles>
      )}
    </div>
  );
}
