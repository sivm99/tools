import type { TraceOptions } from "$/lib/tools/svg";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { runTool } from "@/lib/api";
import type { FileItem } from "@/stores/files-store";

import { countShapes, outlineSvg } from "./outline";
import { svgFile } from "./svg-file";
import { sizeOf } from "./svg-size";
import { parseSvg, writeSvg } from "./xml";

const LINE = "#8f6bff";

export const TRACE_PRESETS: { name: string; options: TraceOptions }[] = [
  {
    name: "Logo",
    options: {
      mode: "color",
      curve: "spline",
      speckle: 8,
      precision: 5,
      layers: 32,
      corner: 60,
    },
  },
  {
    name: "Drawing",
    options: {
      mode: "color",
      curve: "spline",
      speckle: 4,
      precision: 6,
      layers: 16,
      corner: 60,
    },
  },
  {
    name: "Photo",
    options: {
      mode: "color",
      curve: "spline",
      speckle: 10,
      precision: 8,
      layers: 48,
      corner: 180,
    },
  },
  {
    name: "Pixel art",
    options: {
      mode: "color",
      curve: "pixel",
      speckle: 0,
      precision: 8,
      layers: 0,
      corner: 0,
    },
  },
  {
    name: "Black & white",
    options: {
      mode: "bw",
      curve: "spline",
      speckle: 4,
      precision: 6,
      layers: 16,
      corner: 60,
    },
  },
];

export const traceQuery = (item: FileItem | undefined, options: TraceOptions) =>
  queryOptions({
    queryKey: ["svg", "trace", item?.id, options],
    queryFn: async ({ signal }) => {
      const { file } = await runTool(
        "/vector/trace",
        { file: item!.file, options },
        signal,
      );
      const root = parseSvg(await file.text());
      return {
        file: svgFile(writeSvg(root), item!.file.name),
        outline: svgFile(writeSvg(outlineSvg(root, LINE)), "outline.svg"),
        shapes: countShapes(root),
        size: sizeOf(root),
      };
    },
    enabled: !!item,
    placeholderData: keepPreviousData,
  });
