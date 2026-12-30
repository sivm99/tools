import { zImageOptions } from "$/lib/tools/image";
import { useSelector } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";
import {
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
} from "lucide-react";

import { Help } from "@/components/help/help";
import { ImageTool } from "@/components/image/image-tool";
import { turned } from "@/components/image/turn";
import { TurnedPicture } from "@/components/image/turned-picture";
import { Button } from "@/components/ui/button";
import { useToolForm } from "@/hooks/use-tool-form";
import { toolHead } from "@/lib/tool-head";
import { toolSearch } from "@/lib/tool-search";

const zRotate = zImageOptions.pick({ rotate: true, flip: true, flop: true });

function RotatePage() {
  const form = useToolForm(zRotate);
  const turn = useSelector(form.store, (s) => s.values);
  const changed = turn.rotate !== 0 || turn.flip || turn.flop;
  const button =
    "min-h-20 flex-col text-sm aria-pressed:border-accent aria-pressed:bg-accent-soft [&_svg]:size-6 [&_svg]:text-accent";
  return (
    <ImageTool
      options={{ ...turn, quality: 92 }}
      picture={(shown) => <TurnedPicture {...shown} turn={turn} />}
      settings={
        <>
          <div className="grid grid-cols-2 gap-2">
            <h2 className="col-span-2 flex items-center gap-1.5 text-sm font-medium">
              Turn
              <Help topic="/image/rotate#rotate" label="Turn" />
            </h2>
            <Button
              className={button}
              onClick={() => form.setFieldValue("rotate", turned(turn, "left"))}
            >
              <RotateCcw />
              Turn left
            </Button>
            <Button
              className={button}
              onClick={() =>
                form.setFieldValue("rotate", turned(turn, "right"))
              }
            >
              <RotateCw />
              Turn right
            </Button>
            <h2 className="col-span-2 mt-3 text-sm font-medium">Flip</h2>
            <div className="relative grid">
              <Button
                className={button}
                aria-pressed={turn.flop}
                onClick={() => form.setFieldValue("flop", !turn.flop)}
              >
                <FlipVertical2 />
                Mirror
              </Button>
              <Help
                topic="/image/rotate#flop"
                label="Mirror"
                className="absolute top-2 right-2"
              />
            </div>
            <div className="relative grid">
              <Button
                className={button}
                aria-pressed={turn.flip}
                onClick={() => form.setFieldValue("flip", !turn.flip)}
              >
                <FlipHorizontal2 />
                Upside down
              </Button>
              <Help
                topic="/image/rotate#flip"
                label="Upside down"
                className="absolute top-2 right-2"
              />
            </div>
          </div>
          <Button
            look="ghost"
            disabled={!changed}
            onClick={() => {
              form.setFieldValue("rotate", 0);
              form.setFieldValue("flip", false);
              form.setFieldValue("flop", false);
            }}
          >
            Back to the original
          </Button>
        </>
      }
    />
  );
}

export const Route = createFileRoute("/image/rotate")({
  ...toolSearch(zRotate),
  head: toolHead("/image/rotate"),
  component: RotatePage,
});
