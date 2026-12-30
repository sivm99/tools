import { AppError } from "$/lib/errors";
import type { ImageOptions } from "$/lib/tools/image";
import { fitToTarget } from "$/lib/utils/fit-target";
import { Slots } from "$/lib/utils/slots";

const MAX_PIXELS = 80_000_000;
const slots = new Slots(4, 40);

type Format = "jpeg" | "png" | "webp";
const EXTENSION: Record<Format, string> = {
  jpeg: "jpg",
  png: "png",
  webp: "webp",
};

const MESSAGES: Record<string, string> = {
  ERR_IMAGE_TOO_MANY_PIXELS: "is too large. The limit is 80 megapixels.",
  ERR_IMAGE_FORMAT_UNSUPPORTED: "is in a format this server can't open",
};

function outputFormat(from: Bun.Image.Format, wanted: ImageOptions["format"]) {
  if (wanted !== "keep") return wanted;
  return from === "jpeg" || from === "webp" ? from : "png";
}

/** Bun's own image pipeline. It writes no EXIF back, so location and camera data are gone. */
class ImageService {
  process(file: File, options: ImageOptions) {
    return this.#guarded(file, (bytes) =>
      this.#process(bytes, file.name, options),
    );
  }

  placeholder(file: File) {
    return this.#guarded(file, async (bytes) => {
      const image = new Bun.Image(bytes, { maxPixels: MAX_PIXELS });
      const { width, height } = await image.metadata();
      return { width, height, dataUrl: await image.placeholder() };
    });
  }

  #guarded<T>(
    file: File,
    job: (bytes: Uint8Array<ArrayBuffer>) => Promise<T>,
  ): Promise<T> {
    return slots.use(async () => {
      try {
        return await job(await file.bytes());
      } catch (error) {
        const code = (error as { code?: string }).code ?? "";
        if (error instanceof AppError || !code.startsWith("ERR_IMAGE_"))
          throw error;
        throw new AppError(
          422,
          `${file.name} ${MESSAGES[code] ?? "is damaged or isn't an image"}`,
        );
      }
    });
  }

  async #process(
    input: Uint8Array<ArrayBuffer>,
    name: string,
    options: ImageOptions,
  ) {
    const from = await new Bun.Image(input, {
      maxPixels: MAX_PIXELS,
    }).metadata();
    const format = outputFormat(from.format, options.format);
    const encode = (quality: number, scale = 1) =>
      this.#encode(input, format, { ...options, quality }, scale);

    const adjustable =
      format === "jpeg" || (format === "webp" && !options.lossless);
    const result = options.targetKb
      ? await fitToTarget(encode, {
          target: options.targetKb * 1024,
          quality: options.quality,
          adjustable,
        })
      : await encode(options.quality);
    return {
      file: {
        name: `${name.replace(/\.[^.]+$/, "")}.${EXTENSION[format]}`,
        bytes: result.bytes,
      },
      meta: {
        from,
        format,
        width: result.width,
        height: result.height,
        quality: adjustable ? result.quality : null,
        missedTarget:
          options.targetKb > 0 && result.bytes.length > options.targetKb * 1024,
      },
    };
  }

  async #encode(
    input: Uint8Array<ArrayBuffer>,
    format: Format,
    options: ImageOptions,
    scale: number,
  ) {
    const image = new Bun.Image(input, { maxPixels: MAX_PIXELS });
    if (options.rotate) image.rotate(options.rotate);
    if (options.flip) image.flip();
    if (options.flop) image.flop();
    if (options.brightness !== 1 || options.saturation !== 1)
      image.modulate({
        brightness: options.brightness,
        saturation: options.saturation,
      });
    await this.#resize(image, input, options, scale);

    const { quality, lossless, progressive, colors } = options;
    if (format === "jpeg") image.jpeg({ quality, progressive });
    else if (format === "webp") image.webp({ quality, lossless });
    else
      image.png(
        colors >= 2
          ? { palette: true, colors, dither: true, compressionLevel: 9 }
          : { compressionLevel: 9 },
      );
    const bytes = new Uint8Array(await image.bytes());
    return { bytes, quality, width: image.width, height: image.height };
  }

  async #resize(
    image: Bun.Image,
    input: Uint8Array<ArrayBuffer>,
    { width, height, fit, enlarge, rotate }: ImageOptions,
    scale: number,
  ) {
    if (!width && !height && scale === 1) return;
    // Resizing happens after turning, so measure the picture as it will stand.
    const upright = await new Bun.Image(input).metadata();
    const turned = rotate === 90 || rotate === 270;
    const w = turned ? upright.height : upright.width;
    const h = turned ? upright.width : upright.height;
    const boxW = width || (height ? (w * height) / h : w);
    const boxH = height || (width ? (h * width) / w : h);
    image.resize(
      Math.max(1, Math.round(boxW * scale)),
      Math.max(1, Math.round(boxH * scale)),
      { fit: width && height ? fit : "inside", withoutEnlargement: !enlarge },
    );
  }
}

export const imageService = new ImageService();
