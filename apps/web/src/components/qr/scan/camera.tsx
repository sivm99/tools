import { useMutation } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { useFiles } from "@/stores/files-store";

import { readCanvas } from "../read/read-codes";
import { useCamera } from "./camera-store";

const REASONS: Record<string, string> = {
  NotAllowedError:
    "The camera is blocked. Allow it for this site in your browser, or use a picture.",
  NotFoundError: "No camera found. Use a picture instead.",
  NotReadableError: "Another app is using the camera. Close it and try again.",
};

export const useStartCamera = () => {
  const show = useCamera((s) => s.show);
  return useMutation({
    mutationFn: async () => {
      if (!navigator.mediaDevices)
        throw new Error(
          "This browser can't use the camera here. Use a picture.",
        );
      return navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 1280 },
        },
      });
    },
    onSuccess: show,
    onError: (error) => {
      error.message = REASONS[error.name] ?? error.message;
    },
  });
};

const { hide } = useCamera.getState();

/** Looks at the picture a few times a second until there is a code, then keeps that frame as a photo. */
function watch(stream: MediaStream) {
  return (video: HTMLVideoElement | null) => {
    if (!video) return;
    let on = true;
    video.srcObject = stream;
    void video.play().catch(() => null);

    async function look() {
      const { videoWidth: width, videoHeight: height } = video!;
      if (width && video!.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        const canvas = new OffscreenCanvas(width, height);
        canvas
          .getContext("2d", { willReadFrequently: true })!
          .drawImage(video!, 0, 0);
        const codes = await readCanvas(canvas).catch(() => []);
        if (codes.length && on) {
          const photo = await canvas.convertToBlob({ type: "image/png" });
          if (!on) return;
          useFiles
            .getState()
            .replace("scan", [
              new File([photo], "camera.png", { type: "image/png" }),
            ]);
          hide();
          return;
        }
      }
      if (on) setTimeout(look, 180);
    }
    void look();
    return () => {
      on = false;
      // React may only be attaching this again; the camera goes off once the page is really left.
      setTimeout(() => {
        if (video.isConnected) return;
        for (const track of stream.getTracks()) track.stop();
        if (useCamera.getState().stream === stream) hide();
      });
    };
  };
}

const CORNERS =
  "M4 26V12a8 8 0 0 1 8-8h14M74 4h14a8 8 0 0 1 8 8v14M96 74v14a8 8 0 0 1-8 8H74M26 96H12a8 8 0 0 1-8-8V74";

export function Camera({ stream }: { stream: MediaStream }) {
  const attach = useMemo(() => watch(stream), [stream]);
  return (
    <div className="frame rise relative grid min-h-[52dvh] flex-1 place-items-center overflow-hidden rounded-panel bg-black">
      <video
        key={stream.id}
        ref={attach}
        muted
        playsInline
        aria-label="Camera"
        className="absolute inset-0 size-full object-cover"
      />
      <svg
        viewBox="0 0 100 100"
        className="relative w-[min(58%,18rem)] drop-shadow-lg"
        aria-hidden
      >
        <path
          d={CORNERS}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <p className="absolute inset-x-0 bottom-4 text-center text-sm font-medium text-white text-shadow-lg">
        Hold a code inside the corners
      </p>
      <Button
        onClick={hide}
        className="absolute top-3 right-3"
        aria-label="Stop the camera"
      >
        <X aria-hidden />
        Stop
      </Button>
    </div>
  );
}
