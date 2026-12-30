import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import { Help } from "@/components/help/help";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

import { type Format, saveDrawing } from "../export/save";
import { useDraw } from "../store/state";

const FORMATS: Format[] = ["png", "svg", "pdf"];

/** The whole drawing as a file. */
export function SaveAs() {
  const clear = useRef<HTMLInputElement>(null);
  const isEmpty = useDraw(
    ({ file: { drawing } }) =>
      drawing.blocks.length + drawing.shapes.length === 0,
  );
  const save = useMutation({
    networkMode: "always",
    mutationFn: (format: Format) =>
      saveDrawing(format, !clear.current?.checked),
  });
  return (
    <div className="grid gap-2 px-2 py-1">
      <p className="flex items-center gap-1.5 text-sm font-medium">
        Save as a file <Help topic="/draw#export" label="Saving as a file" />
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {FORMATS.map((format) => (
          <Button
            key={format}
            className="min-h-10 px-0 text-sm font-medium uppercase"
            disabled={isEmpty || save.isPending}
            onClick={() => save.mutate(format)}
          >
            {save.isPending && save.variables === format ? "…" : format}
          </Button>
        ))}
      </div>
      <label className="flex min-h-10 items-center gap-2.5 text-sm text-muted">
        <input ref={clear} type="checkbox" className="size-5 accent-accent" />
        See-through background
      </label>
      <Notice error={save.error} />
    </div>
  );
}
