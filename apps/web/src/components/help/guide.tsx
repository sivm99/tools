import { useLocation } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { lazy, Suspense } from "react";
import { useStore } from "zustand";

import { Button } from "@/components/ui/button";
import { openHelp } from "@/lib/help";
import { helpStore } from "@/lib/help/store";

import "./help.css";

const GuideBody = lazy(() => import("./guide-body"));

/** Follows the dialog itself, because anything may open it by its id. */
function follow(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  const stop = new AbortController();
  const watcher = new MutationObserver(() => {
    const { open } = dialog;
    helpStore.setState(open ? { open } : { open, at: null });
  });
  watcher.observe(dialog, { attributeFilter: ["open"] });
  if (!("closedBy" in HTMLDialogElement.prototype))
    dialog.addEventListener(
      "click",
      (e) => {
        const box = dialog.getBoundingClientRect();
        const isInside =
          e.clientX >= box.left &&
          e.clientX <= box.right &&
          e.clientY >= box.top &&
          e.clientY <= box.bottom;
        if (e.target === dialog && !isInside) dialog.close();
      },
      { signal: stop.signal },
    );
  return () => {
    watcher.disconnect();
    stop.abort();
  };
}

/** Every explanation in one place. Mounted once, in the shell; `openHelp()` shows it. */
export function Guide() {
  const { open, at } = useStore(helpStore);
  const path = useLocation({ select: (l) => l.pathname });
  return (
    <dialog
      id="guide"
      ref={follow}
      closedby="any"
      aria-label="Guide"
      className="panel m-auto overflow-clip bg-surface p-0 text-fg"
    >
      {open && (
        <Suspense fallback={<p className="p-5 text-muted">One moment…</p>}>
          <GuideBody key={at} path={path} at={at} />
        </Suspense>
      )}
    </dialog>
  );
}

export const GuideButton = () => (
  <Button className="px-3.5 text-sm" onClick={() => openHelp()}>
    <BookOpen className="text-accent" aria-hidden />
    Guide
  </Button>
);
