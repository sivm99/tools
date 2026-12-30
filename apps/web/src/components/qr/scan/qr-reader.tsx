import { useQuery } from "@tanstack/react-query";
import { Camera as CameraIcon } from "lucide-react";

import { imageIntake } from "@/components/image/image-intake";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import {
  AddFiles,
  DropZone,
  type Intake,
} from "@/components/workbench/drop-zone";
import { Artboard, fitWidth, Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { blobUrl, plural } from "@/lib/utils";
import { useFiles } from "@/stores/files-store";

import { type Reading, readPicture } from "../read/read-codes";
import { Camera, useStartCamera } from "./camera";
import { useCamera } from "./camera-store";
import { FoundCard } from "./found-card";

const intake: Intake = {
  ...imageIntake(1),
  pool: "scan",
  what: "a picture of a code",
};

const Outlined = ({ file, reading }: { file: File; reading: Reading }) => {
  const { width, height, codes } = reading;
  const line = Math.max(width, height) / 130;
  return (
    <div
      className="checker relative"
      style={{
        width: fitWidth(
          Math.max(width, 320),
          (Math.max(width, 320) * height) / width,
        ),
        aspectRatio: `${width} / ${height}`,
      }}
    >
      <img
        src={blobUrl(file)}
        alt="Your picture"
        className="size-full object-fill"
      />
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden
      >
        {codes.map(({ corners }, i) => {
          const [x = 0, y = 0] = corners[0] ?? [];
          return (
            <g key={i} className="rise">
              <polygon
                points={corners.join(" ")}
                fill="var(--accent)"
                fillOpacity={0.18}
                stroke="var(--accent)"
                strokeWidth={line}
                strokeLinejoin="round"
              />
              {codes.length > 1 && (
                <>
                  <circle cx={x} cy={y} r={line * 4} fill="var(--accent)" />
                  <text
                    x={x}
                    y={y + line * 1.7}
                    textAnchor="middle"
                    fontSize={line * 5}
                    fontWeight={700}
                    fill="var(--accent-ink)"
                  >
                    {i + 1}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const NothingFound = () => (
  <div className="text-sm leading-relaxed text-muted">
    <p className="font-display text-lg font-semibold text-fg">
      No code found in this picture
    </p>
    <p className="mt-1">
      Crop closer to the code, take the photo straight on, or avoid shine and
      shadows.
    </p>
  </div>
);

export function QrReader() {
  const item = useFiles((s) => s.scan[0]);
  const stream = useCamera((s) => s.stream);
  const start = useStartCamera();
  const { data, error, isFetching } = useQuery({
    queryKey: ["qr-read", item?.id],
    queryFn: ({ signal }) => readPicture(item!.file, signal),
    enabled: !!item,
    staleTime: Infinity,
    retry: false,
    // Back online, a picture that gave nothing gets its second try on the server.
    refetchOnReconnect: ({ state }) =>
      state.data?.codes.length === 0 && "always",
  });
  const codes = data?.codes ?? [];

  return (
    <Workbench
      settings={
        !stream &&
        item && (
          <div className="grid gap-4" aria-live="polite">
            <Notice error={error} />
            {isFetching && <p className="text-muted">Looking for a code…</p>}
            {data && !codes.length && <NothingFound />}
            {codes.map((code, i) => (
              <FoundCard
                key={i}
                code={code}
                number={codes.length > 1 ? i + 1 : undefined}
              />
            ))}
          </div>
        )
      }
      action={
        !stream && (
          <>
            <Notice error={start.error} />
            <Button
              look={item ? "plain" : "primary"}
              disabled={start.isPending}
              onClick={() => start.mutate()}
            >
              <CameraIcon aria-hidden />
              Use the camera
            </Button>
            {!item && (
              <p className="text-sm leading-snug text-muted">
                Codes are read on your device. Only if that fails, the picture
                goes to our server for one more try, and isn't kept.
              </p>
            )}
          </>
        )
      }
    >
      {stream ? (
        <Camera stream={stream} />
      ) : (
        <DropZone intake={intake}>
          <div className="flex items-center gap-3 px-1 py-2">
            <AddFiles intake={intake}>Another picture</AddFiles>
          </div>
          <Stage>
            {item && data && (
              <Artboard
                label={
                  codes.length
                    ? `${plural(codes.length, "code")} found`
                    : "No code found"
                }
              >
                <Outlined file={item.file} reading={data} />
              </Artboard>
            )}
          </Stage>
        </DropZone>
      )}
    </Workbench>
  );
}
