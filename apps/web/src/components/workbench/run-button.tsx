import type { ReactNode } from "react";

import { Keys } from "@/components/search/keys";
import { Button } from "@/components/ui/button";
import { useProgress } from "@/stores/progress-store";

/** The main button. While it works it shows how much is uploaded, then a moving line. */
export function RunButton({
  path,
  busy,
  children,
  ...props
}: {
  /** API path, to follow its upload. */
  path?: string;
  busy: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  children: ReactNode;
}) {
  const sent = useProgress((s) => (path ? s.sent[path] : undefined));
  const uploading = busy && sent !== undefined && sent < 1;
  return (
    <Button
      look="primary"
      {...props}
      data-shortcut="run"
      disabled={busy || props.disabled}
      aria-busy={busy}
      className="relative w-full overflow-hidden aria-busy:opacity-100"
    >
      {busy && (
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-accent-ink/20"
        >
          <span
            className="block h-full bg-accent-ink/70"
            style={
              uploading
                ? { width: `${sent * 100}%` }
                : { width: "40%", animation: "sweep 1.1s ease-in-out infinite" }
            }
          />
        </span>
      )}
      {uploading
        ? `Sending ${Math.round(sent * 100)}%`
        : busy
          ? "Working…"
          : children}
      {!busy && <Keys id="run" className="opacity-70" />}
    </Button>
  );
}
