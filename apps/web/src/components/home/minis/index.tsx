import type { ComponentType } from "react";

import type { SectionId } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { DrawMini } from "./draw-mini";
import { ImageMini } from "./image-mini";
import { LinksMini } from "./links-mini";
import { PdfMini } from "./pdf-mini";
import { QrMini } from "./qr-mini";
import { SvgMini } from "./svg-mini";

const MINIS: Record<SectionId, ComponentType> = {
  pdf: PdfMini,
  image: ImageMini,
  svg: SvgMini,
  qr: QrMini,
  links: LinksMini,
  draw: DrawMini,
};

/** A selected frame with one section's craft at work inside. Its tag reads out what is going on. */
export function Mini({ id, className }: { id: SectionId; className?: string }) {
  const Drawing = MINIS[id];
  return (
    <div data-mini="" data-frame={id} className={cn("frame", className)}>
      <i className="handle" />
      <i className="handle" />
      <i className="handle" />
      <i className="handle" />
      <div className="overflow-clip bg-surface">
        <Drawing />
      </div>
      <span
        data-readout=""
        aria-hidden
        className="absolute right-3 empty:hidden bottom-0 z-1 translate-y-1/2 rounded-md bg-accent px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-accent-ink tabular-nums"
      >
        {id === "qr" && "tools.hishivam.com"}
      </span>
    </div>
  );
}
