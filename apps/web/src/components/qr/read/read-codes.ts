import { ApiError, askTool } from "@/lib/api";

export type Corner = [x: number, y: number];
export type Code = { text: string; corners: Corner[] };

type Detector = {
  detect: (
    source: ImageBitmapSource,
  ) => Promise<
    { rawValue: string; cornerPoints: { x: number; y: number }[] }[]
  >;
};
type DetectorClass = {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats: () => Promise<string[]>;
};

let detector: Promise<Detector | null> | undefined;

/** The browser's own reader, where it has one for QR codes. */
function getDetector() {
  const { BarcodeDetector } = globalThis as {
    BarcodeDetector?: DetectorClass;
  };
  detector ??= (async () => {
    const formats = (await BarcodeDetector?.getSupportedFormats()) ?? [];
    return BarcodeDetector && formats.includes("qr_code")
      ? new BarcodeDetector({ formats: ["qr_code"] })
      : null;
  })().catch(() => null);
  return detector;
}

type Canvas = OffscreenCanvas;

/** One code at most, but it runs everywhere. Loaded only when the browser has no reader. */
async function readWithJsQr(
  canvas: Canvas,
  inverted: boolean,
): Promise<Code[]> {
  const { default: jsQR } = await import("jsqr");
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  const code = jsQR(data, width, height, {
    inversionAttempts: inverted ? "attemptBoth" : "dontInvert",
  });
  if (!code?.data) return [];
  const { location: l } = code;
  return [
    {
      text: code.data,
      corners: [
        l.topLeftCorner,
        l.topRightCorner,
        l.bottomRightCorner,
        l.bottomLeftCorner,
      ].map(({ x, y }): Corner => [x, y]),
    },
  ];
}

/** Every code on a canvas, in its pixels. `inverted` also accepts light codes on dark. */
export async function readCanvas(canvas: Canvas, inverted = true) {
  const native = await getDetector();
  if (!native) return readWithJsQr(canvas, inverted);
  const codes = await native.detect(canvas);
  return codes
    .filter((code) => code.rawValue)
    .map(({ rawValue, cornerPoints }): Code => ({
      text: rawValue,
      corners: cornerPoints.map(({ x, y }): Corner => [x, y]),
    }));
}

export type Reading = { codes: Code[]; width: number; height: number };

/** Large photos hide a code in noise and small ones lack pixels, so a few sizes are tried. */
const SIDES = [1200, 2400, 640];

/** A second opinion. Without a connection there just isn't one. */
async function askServer(file: File, signal: AbortSignal): Promise<Code[]> {
  if (!navigator.onLine) return [];
  try {
    const found = await askTool<{ codes: Code[] }>(
      "/vector/qr-read",
      { file },
      signal,
    );
    return found.codes;
  } catch (error) {
    if (error instanceof ApiError && error.status === 0) return [];
    throw error;
  }
}

/** Reads a picture here, and only asks the server when nothing turned up. */
export async function readPicture(
  file: File,
  signal: AbortSignal,
): Promise<Reading> {
  const picture = await createImageBitmap(file);
  const { width, height } = picture;
  try {
    for (const side of SIDES) {
      const scale = Math.min(2, side / Math.max(width, height));
      const canvas = new OffscreenCanvas(
        Math.max(1, Math.round(width * scale)),
        Math.max(1, Math.round(height * scale)),
      );
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const codes = await readCanvas(canvas);
      signal.throwIfAborted();
      if (codes.length)
        return {
          width,
          height,
          codes: codes.map(({ text, corners }) => ({
            text,
            corners: corners.map(([x, y]): Corner => [x / scale, y / scale]),
          })),
        };
    }
  } finally {
    picture.close();
  }
  return { codes: await askServer(file, signal), width, height };
}
