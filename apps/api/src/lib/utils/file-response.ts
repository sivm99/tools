const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  txt: "text/plain; charset=utf-8",
};

/** The file is the body; facts about it go in `x-tools-meta` as URI-encoded JSON. */
export function fileResponse(
  file: { name: string; bytes: Uint8Array<ArrayBuffer> },
  meta: Record<string, unknown> = {},
) {
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  return new Response(file.bytes, {
    headers: {
      "content-type": TYPES[extension] ?? "application/octet-stream",
      "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "content-security-policy": "sandbox; default-src 'none'",
      "x-tools-meta": encodeURIComponent(JSON.stringify(meta)),
    },
  });
}
