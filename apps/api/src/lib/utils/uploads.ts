import { AppError } from "$/lib/errors";
import { MAX_FILE, MB, zSecrets } from "$/lib/tools/common";
import type { z } from "zod";

const MAGIC: Record<string, (b: Uint8Array) => boolean> = {
  // Some writers put a few bytes of junk before the header.
  "application/pdf": (b) =>
    new TextDecoder("latin1").decode(b).includes("%PDF-"),
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8,
  "image/png": (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e,
  "image/gif": (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46,
  "image/bmp": (b) => b[0] === 0x42 && b[1] === 0x4d,
  "image/webp": (b) => b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57,
};

/** Goes by the first bytes; the browser's `type` is only a guess from the extension. */
export async function checkFiles(
  files: File[],
  rule: { accept: string[]; minFiles: number; maxFiles: number },
) {
  if (files.length < rule.minFiles)
    throw new AppError(
      422,
      rule.minFiles === 1
        ? "Add a file first"
        : `Add at least ${rule.minFiles} files`,
    );
  if (files.length > rule.maxFiles)
    throw new AppError(422, `At most ${rule.maxFiles} files at once`);
  await Promise.all(
    files.map(async (file) => {
      if (file.size > MAX_FILE)
        throw new AppError(413, `${file.name} is over ${MAX_FILE / MB} MB`);
      const head = await file.slice(0, 1024).bytes();
      if (!rule.accept.some((type) => MAGIC[type]?.(head)))
        throw new AppError(415, `${file.name} isn't a file this tool can open`);
    }),
  );
}

export function parseField<S extends z.ZodType>(
  schema: S,
  raw: unknown,
): z.infer<S> {
  // Elysia turns form fields that look like JSON into objects by itself.
  let value = raw ?? {};
  try {
    if (typeof raw === "string") value = JSON.parse(raw);
  } catch {
    throw new AppError(400, "Those settings aren't readable");
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new AppError(
      422,
      parsed.error.issues[0]?.message ?? "Check the settings and try again",
    );
  return parsed.data;
}

export const parseSecrets = (raw: unknown) => parseField(zSecrets, raw);
