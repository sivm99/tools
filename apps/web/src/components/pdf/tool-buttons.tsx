import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export const IconTool = ({
  icon: Icon,
  name,
  isOff,
  isDanger,
  onClick,
}: {
  icon: LucideIcon;
  name: string;
  isOff?: boolean;
  isDanger?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    title={name}
    aria-label={name}
    disabled={isOff}
    onClick={onClick}
    className={cn(
      "grid size-10 shrink-0 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-35",
      isDanger && "hover:text-danger",
    )}
  >
    <Icon className="size-[18px]" aria-hidden />
  </button>
);

export const TextTool = ({
  isOff,
  onClick,
  children,
}: {
  isOff?: boolean;
  onClick: () => void;
  children: string;
}) => (
  <button
    type="button"
    disabled={isOff}
    onClick={onClick}
    className="min-h-10 rounded-control px-2.5 text-sm text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-35"
  >
    {children}
  </button>
);
