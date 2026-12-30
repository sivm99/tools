import { create } from "zustand";

import { ALL_TOOLS } from "@/lib/catalog";
import { type Pool, useFiles } from "@/stores/files-store";

export type Kind = "pdf" | "image" | "svg";

/** What was dropped on this visit; the files themselves are in files-store. */
export const useHome = create<{ dropped: Kind[] }>()(() => ({ dropped: [] }));

const POOLS: Record<Kind, Pool[]> = {
  pdf: ["pdf"],
  image: ["image", "scan"],
  svg: ["svg"],
};
const NO_FILE_NEEDED = ["/svg/shapes", "/qr/create"];
const FROM_IMAGE = ["/pdf/images-to-pdf", "/svg/trace", "/qr/scan"];

/** The tools that can do something with what was dropped. */
const takes = (kind: Kind, path: string) => {
  if (NO_FILE_NEEDED.includes(path)) return false;
  if (FROM_IMAGE.includes(path)) return kind === "image";
  return path.startsWith(`/${kind}/`);
};

export const offers = (dropped: Kind[]) =>
  ALL_TOOLS.filter(({ path }) => dropped.some((kind) => takes(kind, path)));

export const droppedFiles = (dropped: Kind[]) =>
  dropped.flatMap((kind) =>
    useFiles.getState()[POOLS[kind][0]!].map(({ file }) => file),
  );

export function forgetFiles() {
  const { dropped } = useHome.getState();
  for (const kind of dropped)
    for (const pool of POOLS[kind]) useFiles.getState().set(pool, []);
  useHome.setState({ dropped: [] });
}
