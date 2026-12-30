import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Artboard, fitWidth } from "@/components/workbench/stage";
import { blobUrl } from "@/lib/utils";

import type { Size } from "./picture";

const LOADING: Keyframe[] = [
  { opacity: 0 },
  { opacity: 0, offset: 0.55 },
  { opacity: 1 },
];

function play(image: HTMLElement | null) {
  image?.animate(LOADING, { duration: 2600, easing: "ease-out" });
}

/** The blurred picture with the real one fading in over it, as a visitor on a slow line sees it. */
export const PlaceholderDemo = ({
  file,
  size,
  preview,
}: {
  file: File;
  size: Size;
  preview: string;
}) => (
  <div className="grid w-full justify-items-center gap-5">
    <div className="grid w-full items-center justify-items-center gap-5 md:grid-cols-2">
      <div className="@container grid w-full justify-items-center">
        <Artboard label="What shows first">
          <img
            src={preview}
            alt="Blurred preview"
            style={{
              aspectRatio: `${size.width} / ${size.height}`,
              width: fitWidth(size.width, size.height, "36dvh"),
            }}
          />
        </Artboard>
      </div>
      <div className="@container mt-6 grid w-full justify-items-center md:mt-0">
        <Artboard label="How it loads">
          <div
            data-demo
            style={{
              backgroundImage: `url("${preview}")`,
              backgroundSize: "100% 100%",
              aspectRatio: `${size.width} / ${size.height}`,
              width: fitWidth(size.width, size.height, "36dvh"),
            }}
          >
            <img ref={play} src={blobUrl(file)} alt="" className="size-full" />
          </div>
        </Artboard>
      </div>
    </div>
    <Button
      className="mt-6"
      onClick={(e) =>
        play(
          e.currentTarget.parentElement!.querySelector<HTMLElement>(
            "[data-demo] img",
          ),
        )
      }
    >
      <RotateCcw />
      Load it again
    </Button>
  </div>
);
