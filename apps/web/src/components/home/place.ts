import { toast } from "sonner";

import { imageIntake } from "@/components/image/image-intake";
import { type Intake, takeFiles } from "@/components/workbench/drop-zone";
import { useFiles } from "@/stores/files-store";

import { kindOf } from "./drop";
import { type Kind, useHome } from "./home-store";

const INTAKES: Record<Kind, Intake> = {
  pdf: { pool: "pdf", accept: "application/pdf,.pdf", max: 30, what: "PDFs" },
  image: imageIntake(),
  svg: {
    pool: "svg",
    accept: "image/svg+xml,.svg",
    max: 30,
    what: "SVG files",
  },
};

/** Puts files where the tools look for them. What was there before makes room. */
export async function placeFiles(list: Iterable<File>) {
  const groups = Map.groupBy(list, (file) => kindOf(file.type, file.name));
  if (groups.delete(null) && !groups.size)
    toast.error(
      "Nothing here opens that file. Try a PDF, a picture or an SVG.",
    );
  const store = useFiles.getState();
  const dropped: Kind[] = [];
  for (const [kind, files] of groups) {
    if (!kind) continue;
    const intake = INTAKES[kind];
    store.set(intake.pool, []);
    await takeFiles(files, intake);
    const taken = useFiles.getState()[intake.pool];
    if (taken.length) dropped.push(kind);
    if (kind === "image") store.set("scan", taken.slice(0, 1));
  }
  if (dropped.length) useHome.setState({ dropped });
}
