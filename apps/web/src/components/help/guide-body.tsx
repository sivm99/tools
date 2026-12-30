import { ChevronRight, X } from "lucide-react";
import { type ReactNode, use, useState } from "react";

import { Button } from "@/components/ui/button";
import { loadAll } from "@/lib/help";
import {
  entriesOf,
  guideOf,
  searchEntries,
  type ToolHelp,
} from "@/lib/help/entries";
import type { HelpTexts } from "@/lib/help/types";

import { TopicText } from "./topic-card";

const MOST = 40;

const show = (el: HTMLElement | null) => {
  if (!el) return;
  el.scrollIntoView({ block: "start" });
  el.querySelector("summary")?.focus({ preventScroll: true });
};

function Entry({
  title,
  note,
  isOpen,
  isTarget,
  children,
}: {
  title: string;
  note?: string;
  isOpen?: boolean;
  isTarget?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={isOpen || isTarget}
      ref={isTarget ? show : undefined}
      className="help-entry scroll-mt-2 border-b last:border-b-0"
    >
      <summary className="flex min-h-11 items-center gap-2 py-1.5 font-medium hover:text-accent">
        <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
        <span className="flex-1">{title}</span>
        {note && (
          <span className="text-[13px] font-normal text-muted">{note}</span>
        )}
      </summary>
      <div className="pb-4 pl-6 text-sm">{children}</div>
    </details>
  );
}

const Settings = ({ tool, at }: { tool: ToolHelp; at: string | null }) =>
  tool.fields.map(({ id, topic }) => (
    <Entry key={id} title={topic.title} isTarget={id === at}>
      <TopicText topic={topic} />
    </Entry>
  ));

/** The tool on this page: its steps are open, its settings follow. */
const ThisTool = ({ tool, at }: { tool: ToolHelp; at: string | null }) => (
  <section>
    <h3 className="font-display text-lg font-semibold">{tool.name}</h3>
    {tool.topic && (
      <div className="pb-3 text-sm">
        <TopicText topic={tool.topic} />
      </div>
    )}
    <Settings tool={tool} at={at} />
  </section>
);

function Everything({
  texts,
  path,
  at,
}: {
  texts: HelpTexts;
  path: string;
  at: string | null;
}) {
  const guide = guideOf(texts);
  const here = guide
    .flatMap((section) => section.tools)
    .find((tool) => tool.path === path);
  return (
    <>
      {here && <ThisTool tool={here} at={at} />}
      {guide.map((section) => {
        const tools = section.tools.filter((tool) => tool !== here);
        if (!tools.length) return null;
        return (
          <section key={section.id} data-section={section.id}>
            <h3 className="font-display text-lg font-semibold text-accent">
              {section.name}
            </h3>
            {tools.map((tool) => (
              <Entry
                key={tool.path}
                title={tool.name}
                isTarget={tool.path === at}
                isOpen={at?.startsWith(`${tool.path}#`)}
              >
                {tool.topic && <TopicText topic={tool.topic} />}
                <div className="mt-3">
                  <Settings tool={tool} at={at} />
                </div>
              </Entry>
            ))}
          </section>
        );
      })}
    </>
  );
}

function Results({ texts, query }: { texts: HelpTexts; query: string }) {
  const names = new Map(
    guideOf(texts).flatMap(({ tools }) =>
      tools.map((tool) => [tool.path, tool.name] as const),
    ),
  );
  const hits = searchEntries(entriesOf(texts), query);
  if (!hits.length)
    return (
      <p className="text-muted">
        Nothing found for “{query}”. Try a shorter word.
      </p>
    );
  return (
    <div>
      {hits.slice(0, MOST).map(({ id, path, topic }) => (
        <Entry
          key={id}
          title={topic.title}
          note={id === path ? "How it works" : names.get(path)}
        >
          <TopicText topic={topic} />
        </Entry>
      ))}
    </div>
  );
}

export default function GuideBody({
  path,
  at,
}: {
  path: string;
  at: string | null;
}) {
  const texts = use(loadAll());
  const [query, setQuery] = useState("");
  const isEmpty = !Object.keys(texts.tools).length;
  return (
    <div className="flex h-full flex-col">
      <header className="grid gap-2 border-b p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Guide</h2>
          <Button
            look="ghost"
            aria-label="Close"
            className="-mr-2 w-11 px-0"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          >
            <X />
          </Button>
        </div>
        <input
          type="search"
          aria-label="Search the guide"
          placeholder="Try “KB” or “password”"
          autoComplete="off"
          value={query}
          onChange={({ target }) => setQuery(target.value)}
          className="control"
        />
      </header>
      <div className="relative grid min-h-0 flex-1 content-start gap-6 overflow-y-auto overscroll-contain p-4">
        {isEmpty && (
          <p>
            The guide couldn't be loaded. Check your connection and open it
            again.
          </p>
        )}
        {!isEmpty &&
          (query.trim() ? (
            <Results texts={texts} query={query.trim()} />
          ) : (
            <Everything texts={texts} path={path.replace(/\/$/, "")} at={at} />
          ))}
      </div>
    </div>
  );
}
