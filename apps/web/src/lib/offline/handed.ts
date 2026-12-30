import { inbox } from "./db";

type LaunchQueue = {
  setConsumer(
    take: (launch: { files?: readonly FileSystemFileHandle[] }) => void,
  ): void;
};

/** The home page sorts files into the tools' lists. */
async function hand(files: File[]) {
  if (!files.length) return;
  const { place } = await import("@/components/home/drop");
  await place(files);
}

/** Files shared from another app (kept by the worker) or opened with this one. */
export async function takeHandedFiles() {
  const { launchQueue } = window as Window & { launchQueue?: LaunchQueue };
  launchQueue?.setConsumer(({ files }) => {
    if (files?.length)
      void Promise.all(files.map((file) => file.getFile())).then(hand);
  });
  await hand(await inbox.take());
}
