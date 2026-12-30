import { Artboard } from "@/components/workbench/stage";
import { blobUrl } from "@/lib/utils";

import { Compare } from "./compare";
import type { Shown } from "./image-tool";

/** The same sums as the server's (Rec. 601 weights); CSS `saturate()` uses others and looks different. */
function matrix(brightness: number, saturation: number) {
  const grey = [0.299, 0.587, 0.114].map((w) => w * (1 - saturation));
  return [0, 1, 2]
    .map((row) =>
      [
        ...grey.map((g, i) => (g + (i === row ? saturation : 0)) * brightness),
        0,
        0,
      ].join(" "),
    )
    .concat("0 0 0 1 0")
    .join(" ");
}

export function AdjustedPicture({
  item,
  size,
  result,
  brightness,
  saturation,
}: Shown & { brightness: number; saturation: number }) {
  // A new id for new values, because Safari keeps drawing the old filter otherwise.
  const id = `adjust-${brightness}-${saturation}`.replaceAll(".", "_");
  return (
    <Artboard label={`${size.width} × ${size.height}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id={id} colorInterpolationFilters="sRGB">
          <feColorMatrix values={matrix(brightness, saturation)} />
        </filter>
      </svg>
      <Compare
        before={item.file}
        width={size.width}
        height={size.height}
        after={
          <>
            <img
              src={blobUrl(item.file)}
              alt="After"
              style={{ filter: `url(#${id})` }}
            />
            {result && <img src={blobUrl(result.file)} alt="" />}
          </>
        }
      />
    </Artboard>
  );
}
