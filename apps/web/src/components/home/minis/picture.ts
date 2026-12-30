import { hash } from "./maths";

const WIDTH = 640;
const HEIGHT = 400;
const LAYERS = ["#5a6c9c", "#3d5486", "#27406f", "#152a52", "#0a1733"];

const ridge = (x: number, layer: number) =>
  HEIGHT * (0.5 + layer * 0.095) -
  26 * Math.sin(x / (118 - layer * 9) + layer * 2.1) -
  15 * Math.sin(x / 47 + layer * 4.3) -
  5 * Math.sin(x / 13 + layer) -
  2 * Math.sin(x / 4.7 + layer * 7);

function paint(context: OffscreenCanvasRenderingContext2D) {
  const sky = context.createLinearGradient(0, 0, 0, HEIGHT * 0.75);
  sky.addColorStop(0, "#0c1a44");
  sky.addColorStop(0.42, "#24709c");
  sky.addColorStop(0.75, "#7fd9e6");
  sky.addColorStop(1, "#ffd9a0");
  context.fillStyle = sky;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 90; i++) {
    context.fillStyle = `rgb(255 255 255 / ${0.2 + hash(i) * 0.7})`;
    const y = hash(i + 500) ** 2 * HEIGHT * 0.36;
    context.fillRect(hash(i + 200) * WIDTH, y, 1.6, 1.6);
  }
  const glow = context.createRadialGradient(430, 178, 20, 430, 178, 190);
  glow.addColorStop(0, "rgb(255 236 190 / 0.95)");
  glow.addColorStop(1, "rgb(255 220 160 / 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "#fff6dd";
  context.beginPath();
  context.arc(430, 178, 40, 0, Math.PI * 2);
  context.fill();
  LAYERS.forEach((color, layer) => {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(0, HEIGHT);
    for (let x = 0; x <= WIDTH; x += 2) context.lineTo(x, ridge(x, layer));
    context.lineTo(WIDTH, HEIGHT);
    context.fill();
  });
  // Grain, as every camera leaves: it is what makes the PNG heavy.
  const pixels = context.getImageData(0, 0, WIDTH, HEIGHT);
  let seed = 7;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const grain = (seed % 13) - 6;
    for (let c = 0; c < 3; c++) pixels.data[i + c]! += grain;
  }
  context.putImageData(pixels, 0, 0);
}

export type Version = { label: string; bytes: number; bitmap: ImageBitmap };

/** The picture as a PNG, then as smaller and smaller JPEGs. The sizes shown are the real ones. */
export async function versions(): Promise<Version[]> {
  const canvas = new OffscreenCanvas(WIDTH, HEIGHT);
  const context = canvas.getContext("2d");
  if (!context) return [];
  paint(context);
  const encode = async (label: string, options: ImageEncodeOptions) => {
    const blob = await canvas.convertToBlob(options);
    return {
      label,
      bytes: blob.size,
      bitmap: await createImageBitmap(blob),
    };
  };
  return Promise.all([
    encode("PNG", { type: "image/png" }),
    ...[0.7, 0.3, 0.04].map((quality) =>
      encode("JPEG", { type: "image/jpeg", quality }),
    ),
  ]);
}
