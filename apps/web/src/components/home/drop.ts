import type { Kind } from "./home-store";

export const ACCEPT = "application/pdf,.pdf,image/*,.heic,.heif,.svg";

export function kindOf(type: string, name = ""): Kind | null {
  if (type === "image/svg+xml" || /\.svg$/i.test(name)) return "svg";
  if (type === "application/pdf" || /\.pdf$/i.test(name)) return "pdf";
  if (type.startsWith("image/") || /\.hei[cf]$/i.test(name)) return "image";
  return null;
}

/** What takes files in is only loaded once there is one. */
export async function place(files: File[]) {
  const { placeFiles } = await import("./place");
  await placeFiles(files);
}

/** The whole page takes files. While one is held over it, `data-drag` says which section wants it. */
export function catchFiles(page: HTMLElement | null) {
  if (!page) return;
  const stop = new AbortController();
  const { signal } = stop;
  let depth = 0;
  const leave = () => {
    depth = 0;
    delete page.dataset.drag;
  };
  const files = (e: DragEvent) =>
    e.dataTransfer?.types.includes("Files") ? e.dataTransfer : null;
  window.addEventListener(
    "dragenter",
    (e) => {
      const data = files(e);
      if (!data) return;
      depth++;
      page.dataset.drag = kindOf(data.items[0]?.type ?? "") ?? "any";
    },
    { signal },
  );
  window.addEventListener(
    "dragleave",
    (e) => files(e) && --depth <= 0 && leave(),
    { signal },
  );
  window.addEventListener("dragover", (e) => files(e) && e.preventDefault(), {
    signal,
  });
  window.addEventListener(
    "drop",
    (e) => {
      const data = files(e);
      leave();
      if (!data) return;
      e.preventDefault();
      void place([...data.files]);
    },
    { signal },
  );
  window.addEventListener(
    "paste",
    (e) => {
      if (e.clipboardData?.files.length) void place([...e.clipboardData.files]);
    },
    { signal },
  );
  return () => stop.abort();
}
