import { useMutation } from "@tanstack/react-query";
import {
  CircleCheck,
  CircleX,
  CodeXml,
  Copy,
  Download,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { copyText } from "@/components/links/copy-button";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { cn, download } from "@/lib/utils";

import { TYPE_INFO } from "../content/types";
import { tooLong } from "../draw/matrix";
import { SvgView } from "../draw/svg-view";
import { copyPicture, toFile, toSvg } from "./export";
import type { Qr } from "./use-qr";
import type { Verdict } from "./verdict";

const LOOKS = {
  good: { icon: CircleCheck, colour: "text-accent" },
  risky: { icon: TriangleAlert, colour: "text-links" },
  bad: { icon: CircleX, colour: "text-danger" },
};

const VerdictLine = ({ verdict }: { verdict: Verdict }) => {
  const { icon: Icon, colour } = LOOKS[verdict.level];
  return (
    <div role="status" className="flex gap-2.5 text-sm leading-snug">
      <Icon className={cn("mt-px size-[18px] shrink-0", colour)} aria-hidden />
      <div>
        <p className="font-medium">{verdict.title}</p>
        {verdict.advice.slice(0, 2).map((line) => (
          <p key={line} className="text-muted">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
};

export function QrAction({
  qr: { values, text, drawing, verdict },
}: {
  qr: Qr;
}) {
  const width = Number(values.px);
  const save = useMutation({
    mutationFn: async () =>
      download(
        await toFile(drawing!, {
          format: values.format,
          width,
          name: `qr-${values.type}`,
        }),
      ),
  });
  const copy = useMutation({
    mutationFn: () => copyPicture(drawing!, width),
    onSuccess: () => toast.success("Picture copied"),
    onError: () => toast.error("Your browser can't copy pictures"),
  });
  const off = text === null || !drawing;
  const square = "size-11 px-0";
  return (
    <>
      <Notice error={save.error} />
      <div className="flex items-center gap-3">
        {/* On a phone the canvas is out of sight while the settings are open. */}
        {drawing && !off && (
          <SvgView
            root={drawing.root}
            className="h-11 shrink-0 rounded-md lg:hidden"
          />
        )}
        {verdict ? (
          <VerdictLine verdict={verdict} />
        ) : (
          <p role="status" className="text-sm text-muted">
            {text === null
              ? `${TYPE_INFO[values.type].needs} to get your code.`
              : drawing
                ? "Checking that it scans…"
                : tooLong}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          look="primary"
          className="flex-1"
          disabled={off || save.isPending}
          onClick={() => save.mutate()}
        >
          <Download aria-hidden />
          Download{" "}
          {values.format === "webp" ? "WebP" : values.format.toUpperCase()}
        </Button>
        <Button
          className={square}
          disabled={off}
          aria-label="Copy picture"
          title="Copy picture"
          onClick={() => copy.mutate()}
        >
          <Copy aria-hidden />
        </Button>
        <Button
          className={square}
          disabled={off}
          aria-label="Copy SVG code"
          title="Copy SVG code"
          onClick={async () =>
            copyText(await toSvg(drawing!, width), "SVG code copied")
          }
        >
          <CodeXml aria-hidden />
        </Button>
      </div>
    </>
  );
}
