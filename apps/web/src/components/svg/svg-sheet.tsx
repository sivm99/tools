import { ClipboardPaste, Shapes } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { FileStrip } from "@/components/image/file-strip";
import { Button } from "@/components/ui/button";
import { DropZone, type Intake } from "@/components/workbench/drop-zone";
import { closeOutside } from "@/lib/close-outside";
import { useFiles } from "@/stores/files-store";

import { SAMPLE } from "./sample";
import { findSvg, toSvgFile } from "./svg-file";

function takeCode(code: string, { max }: Intake) {
  try {
    useFiles
      .getState()
      .add("svg", [toSvgFile(findSvg(code), "pasted.svg")], max);
    return true;
  } catch (error) {
    toast.error((error as Error).message);
    return false;
  }
}

/** ⌘V anywhere on the page, unless someone is typing. */
const listen = (intake: Intake) => (area: HTMLElement | null) => {
  if (!area) return;
  const paste = (e: ClipboardEvent) => {
    const typing = (e.target as Element).closest?.("input, textarea, dialog");
    const text = e.clipboardData?.getData("text/plain") ?? "";
    if (typing || e.clipboardData?.files.length || !/<svg[\s>]/i.test(text))
      return;
    takeCode(text, intake);
  };
  window.addEventListener("paste", paste);
  return () => window.removeEventListener("paste", paste);
};

const openNext = (button: HTMLElement) =>
  (button.nextElementSibling as HTMLDialogElement).showModal();

const PasteCode = ({ intake }: { intake: Intake }) => (
  <>
    <Button
      onClick={(e) => openNext(e.currentTarget)}
      className="px-3.5 text-sm font-medium"
    >
      <ClipboardPaste className="text-accent" aria-hidden />
      Paste code
    </Button>
    <dialog
      ref={closeOutside}
      aria-label="Paste SVG code"
      {...{ closedby: "any" }}
      className="panel m-auto w-[min(40rem,calc(100vw-1.5rem))] bg-surface p-4 text-fg backdrop:bg-bg/70 backdrop:backdrop-blur-sm open:rise"
    >
      <form
        method="dialog"
        className="grid gap-3"
        onSubmit={(e) => {
          const code = String(new FormData(e.currentTarget).get("code"));
          if (takeCode(code, intake)) e.currentTarget.reset();
          else e.preventDefault();
        }}
      >
        <label className="grid gap-1.5 text-sm font-medium">
          SVG code
          <textarea
            name="code"
            required
            autoFocus
            rows={10}
            spellCheck={false}
            placeholder='<svg viewBox="0 0 24 24">…</svg>'
            className="control resize-none font-mono"
          />
        </label>
        <Button look="primary" type="submit">
          Use this code
        </Button>
      </form>
    </dialog>
  </>
);

/** Every SVG tool starts here: drop files, paste code, or try the sample. */
export function SvgSheet({
  intake,
  children,
}: {
  intake: Intake;
  children: ReactNode;
}) {
  const empty = useFiles((s) => s.svg.length === 0);
  return (
    <div ref={listen(intake)} className="relative flex flex-1 flex-col">
      <DropZone intake={intake}>
        <div className="flex items-center gap-2">
          <div className="min-w-0">
            <FileStrip intake={intake} />
          </div>
          <PasteCode intake={intake} />
        </div>
        {children}
      </DropZone>
      {empty && (
        <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2">
          <PasteCode intake={intake} />
          <Button
            className="px-3.5 text-sm font-medium"
            onClick={() =>
              useFiles
                .getState()
                .add("svg", [toSvgFile(SAMPLE, "hills.svg")], intake.max)
            }
          >
            <Shapes className="text-accent" aria-hidden />
            Try a sample
          </Button>
        </div>
      )}
    </div>
  );
}
