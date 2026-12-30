import { inbox } from "../lib/offline/db";
import { drainSaved, JOBS_TAG, notify } from "../lib/offline/drain";
import type { Job } from "../lib/offline/job";
import type { ToWorker } from "../lib/offline/messages";
import {
  asset,
  dropOldVersions,
  installShell,
  isAsset,
  isEntry,
  isShellFile,
  saveTools,
  shellFile,
} from "./store";

declare const self: ServiceWorkerGlobalScope;

const PATIENCE = 3000;

self.addEventListener("install", (event) => event.waitUntil(installShell()));

self.addEventListener("activate", (event) =>
  event.waitUntil(
    Promise.all([
      dropOldVersions(),
      self.registration.navigationPreload?.enable(),
      self.clients.claim(),
    ]),
  ),
);

/** The network when it answers in time, else the saved page. Every address is the same page. */
async function page(event: FetchEvent) {
  const network = (async () =>
    ((await event.preloadResponse) as Response | undefined) ??
    fetch(event.request))();
  event.waitUntil(network.catch(() => undefined));
  const late = new Promise<undefined>((resolve) =>
    setTimeout(resolve, PATIENCE, undefined),
  );
  const answer = await Promise.race([network.catch(() => undefined), late]);
  if (answer && answer.status < 500) return answer;
  return (await shellFile("/")) ?? network;
}

async function takeShared(request: Request) {
  const form = await request.formData();
  const files = form.getAll("files").filter((item) => item instanceof File);
  if (files.length) await inbox.put(files);
  return Response.redirect("/", 303);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (origin !== self.location.origin || pathname.startsWith("/api/")) return;
  if (request.method === "POST" && pathname === "/share")
    event.respondWith(takeShared(request));
  if (request.method !== "GET") return;
  if (isAsset(pathname)) event.respondWith(asset(event, pathname));
  else if (request.mode === "navigate" && !/\.\w+$/.test(pathname))
    event.respondWith(page(event));
  else if (isShellFile(pathname))
    event.respondWith(
      shellFile(pathname).then((saved) => saved ?? fetch(request)),
    );
});

self.addEventListener("message", (event) => {
  const message = event.data as ToWorker;
  switch (message.type) {
    case "save":
      event.waitUntil(
        saveTools(message.used, message.all).catch(() => undefined),
      );
      break;
    case "compare": {
      const same = isEntry(message.entry);
      event.ports[0]?.postMessage(same);
      if (same) event.waitUntil(self.skipWaiting());
      break;
    }
    case "activate":
      event.waitUntil(self.skipWaiting());
      break;
  }
});

async function tell(job: Job) {
  const windows = await self.clients.matchAll({ type: "window" });
  if (windows.some((client) => client.visibilityState === "visible")) return;
  await notify(self.registration, job);
}

/** Failing makes the browser try the sync again later. */
async function finishJobs() {
  const { offline, next } = await drainSaved(tell);
  if (offline || next !== null) throw new Error("Some jobs are still waiting");
}

self.addEventListener("sync", (event) => {
  if (event.tag === JOBS_TAG) event.waitUntil(finishJobs());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { page: path } = event.notification.data as { page: string };
  event.waitUntil(
    self.clients
      .matchAll({ type: "window" })
      .then(([open]) => (open ? open.focus() : self.clients.openWindow(path))),
  );
});
