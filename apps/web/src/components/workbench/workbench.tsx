import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { GuideButton } from "@/components/help/guide";
import { Help } from "@/components/help/help";
import { findTool, sectionOf } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { ToolSwitcher } from "./tool-switcher";

function ToolTitle() {
  const path = useLocation({ select: (l) => l.pathname });
  const tool = findTool(path);
  const section = sectionOf(path);
  if (!tool || !section) return null;
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-1">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-display text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)] leading-tight font-semibold tracking-tight">
            {tool.name}
          </h1>
          <Help
            key={tool.path}
            topic={tool.path}
            label="How it works"
            className="size-6 [&>svg]:size-[18px]"
          />
        </div>
        <p className="mt-1 max-w-xl text-[15px] text-muted">{tool.does}</p>
      </div>
      <div className="flex gap-2">
        <ToolSwitcher section={section} path={tool.path} />
        <GuideButton />
      </div>
    </div>
  );
}

/**
 * The layout of every tool: work on the left, settings in a panel on the right (below it on a phone),
 * the main button always in reach at the panel's foot.
 */
export function Workbench({
  children,
  settings,
  action,
}: {
  children: ReactNode;
  settings?: ReactNode;
  action?: ReactNode;
}) {
  const panel = settings || action;
  return (
    <div className="flex flex-col md:min-h-[calc(100dvh-3rem)]">
      <ToolTitle />
      <div
        className={cn(
          "grid flex-1 gap-4",
          panel && "lg:grid-cols-[minmax(0,1fr)_348px]",
        )}
      >
        <section aria-label="Your work" className="flex min-w-0 flex-col">
          {children}
        </section>
        {panel && (
          <aside
            aria-label="Settings"
            className="panel flex flex-col self-start lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)]"
          >
            {settings && (
              <div className="grid gap-5 overflow-y-auto overscroll-contain p-4 lg:p-5">
                {settings}
              </div>
            )}
            {action && (
              <div className="sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-10 grid gap-2.5 rounded-b-panel border-t bg-surface p-3 first:rounded-t-panel first:border-t-0 md:bottom-0 lg:p-4">
                {action}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
