import { Artboard, fitWidth } from "@/components/workbench/stage";
import { blobUrl } from "@/lib/utils";

import type { Shown } from "./image-tool";
import { isSideways, type Turn, turnCss } from "./turn";

/** Turned by CSS at once; the server's picture goes on top when it is ready. */
export function TurnedPicture({
  item,
  size,
  result,
  turn,
}: Shown & { turn: Turn }) {
  const sideways = isSideways(turn.rotate);
  const width = sideways ? size.height : size.width;
  const height = sideways ? size.width : size.height;
  return (
    <Artboard label={`${width} × ${height}`}>
      <div
        className="checker relative max-w-full overflow-hidden [container-type:size]"
        style={{
          aspectRatio: `${width} / ${height}`,
          width: fitWidth(width, height),
        }}
      >
        <img
          src={blobUrl(item.file)}
          alt={item.file.name}
          className="absolute top-1/2 left-1/2 max-w-none -translate-1/2"
          style={{
            width: sideways ? "100cqh" : "100cqw",
            height: sideways ? "100cqw" : "100cqh",
            transform: turnCss(turn),
          }}
        />
        {result && (
          <img
            src={blobUrl(result.file)}
            alt=""
            className="absolute inset-0 size-full"
          />
        )}
      </div>
    </Artboard>
  );
}
