import { type ReactNode, Suspense } from "react";

import { closeOverlay, type Overlay, useSearch } from "@/stores/search-store";

/** Follows the dialog itself, because buttons elsewhere open it by its id. */
const follow = (id: Overlay) => (dialog: HTMLDialogElement | null) => {
  if (!dialog) return;
  const watcher = new MutationObserver(() =>
    useSearch.getState().follow(id, dialog.open),
  );
  watcher.observe(dialog, { attributeFilter: ["open"] });
  const stop = new AbortController();
  // The dialog itself is only hit beside its content: on the backdrop.
  dialog.addEventListener(
    "click",
    (e) => e.target === dialog && dialog.close(),
    { signal: stop.signal },
  );
  return () => {
    watcher.disconnect();
    stop.abort();
  };
};

const FOLLOW: Record<Overlay, ReturnType<typeof follow>> = {
  "command-menu": follow("command-menu"),
  "tool-map": follow("tool-map"),
  shortcuts: follow("shortcuts"),
};

/** A native dialog that is always there and only filled while it is open. */
export function OverlayDialog({
  id,
  label,
  className,
  head,
  children,
}: {
  id: Overlay;
  label: string;
  className: string;
  /** There from the start, so a phone brings up its keyboard for a field in it. */
  head?: ReactNode;
  children: ReactNode;
}) {
  const open = useSearch((s) => s.open === id);
  return (
    <dialog
      id={id}
      ref={FOLLOW[id]}
      aria-label={label}
      className={className}
      tabIndex={-1}
    >
      {head}
      {open && (
        <Suspense
          fallback={<p className="p-5 text-sm text-muted">One moment…</p>}
        >
          {children}
        </Suspense>
      )}
    </dialog>
  );
}

export const CloseButton = ({ className }: { className?: string }) => (
  <button type="button" className={className} onClick={closeOverlay}>
    Close
  </button>
);
