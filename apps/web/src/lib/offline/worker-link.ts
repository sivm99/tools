import { toast } from "sonner";

import { useFiles } from "@/stores/files-store";

import type { ToWorker } from "./messages";

type Connection = { saveData?: boolean; effectiveType?: string };

const HOUR = 60 * 60_000;

const send = (worker: ServiceWorker | null, message: ToWorker) =>
  worker?.postMessage(message);

function isMetered() {
  const { connection } = navigator as Navigator & { connection?: Connection };
  return !!connection?.saveData || /2g/.test(connection?.effectiveType ?? "");
}

/** Asks for everything this page already uses first, then the tools that weren't opened yet. */
function saveTools(worker: ServiceWorker | null) {
  const used = performance
    .getEntriesByType("resource")
    .map(({ name }) => new URL(name))
    .filter(({ origin }) => origin === window.location.origin)
    .map(({ pathname }) => pathname);
  send(worker, { type: "save", used, all: !isMetered() });
}

const hasFiles = () =>
  Object.values(useFiles.getState()).some(
    (value) => Array.isArray(value) && value.length > 0,
  );

function offerUpdate(worker: ServiceWorker) {
  toast("There's a new version", {
    id: "new-version",
    duration: Number.POSITIVE_INFINITY,
    description: hasFiles()
      ? "Download what you're working on first."
      : undefined,
    action: {
      label: "Refresh",
      onClick: () => {
        // Another tab may have switched to it already.
        if (worker.state !== "installed") {
          window.location.reload();
          return;
        }
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => window.location.reload(),
          { once: true },
        );
        send(worker, { type: "activate" });
      },
    },
  });
}

/** A page that was just loaded may already be the new version: then only the worker moves on. */
function handleWaiting(worker: ServiceWorker) {
  const entry = document.querySelector<HTMLScriptElement>(
    'script[type="module"][src]',
  )?.src;
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = ({ data }: MessageEvent<boolean>) => {
    port1.close();
    if (!data) offerUpdate(worker);
  };
  const message: ToWorker = {
    type: "compare",
    entry: entry ? new URL(entry).pathname : "",
  };
  worker.postMessage(message, [port2]);
}

function followUpdates(registration: ServiceWorkerRegistration) {
  const { serviceWorker } = navigator;
  if (registration.waiting && serviceWorker.controller)
    handleWaiting(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed" && serviceWorker.controller)
        handleWaiting(worker);
    });
  });
  let checked = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (Date.now() - checked < HOUR) return;
    checked = Date.now();
    registration.update().catch(() => undefined);
  });
}

const idle = () =>
  new Promise<void>((resolve) => {
    if ("requestIdleCallback" in window)
      requestIdleCallback(() => resolve(), { timeout: 10_000 });
    else setTimeout(resolve, 2000);
  });

/** The worker only exists in builds: in development it would hide changes. */
export async function startWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  followUpdates(
    await navigator.serviceWorker.register("/sw.js", {
      updateViaCache: "none",
    }),
  );
  const { active } = await navigator.serviceWorker.ready;
  await idle();
  saveTools(active);
}
