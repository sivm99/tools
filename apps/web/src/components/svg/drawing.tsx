import type { ReactNode } from "react";

import { Artboard, fitWidth } from "@/components/workbench/stage";
import { blobUrl, cn } from "@/lib/utils";

import { showSize, type Size } from "./svg-size";

/** An SVG on the stage, always as a picture: that way nothing inside it can run or load. */
export const Drawing = ({
  file,
  size,
  label,
  tallest,
  faded,
}: {
  file: Blob;
  size: Size;
  label?: ReactNode;
  tallest?: string;
  faded?: boolean;
}) => {
  const { width, height } = showSize(size);
  return (
    <Artboard
      label={label}
      className={cn("mb-8 transition-opacity sm:mb-0", faded && "opacity-70")}
    >
      <img
        src={blobUrl(file)}
        alt="Your drawing"
        draggable={false}
        className="checker block"
        style={{
          aspectRatio: `${width} / ${height}`,
          width: fitWidth(width, height, tallest),
        }}
      />
    </Artboard>
  );
};
