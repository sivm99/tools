import type { ComponentType, ReactNode } from "react";

import { aboutTool } from "@/lib/seo/about";

import { MadeBy } from "./made-by";

export type LinkTo = ComponentType<{
  to: string;
  className?: string;
  children: ReactNode;
}>;

/** What the tool does, how to use it and what people ask, below the tool itself. */
export function AboutTool({ path, To }: { path: string; To: LinkTo }) {
  const about = aboutTool(path);
  if (!about) return null;
  const { section, topic, questions, others } = about;
  return (
    <section
      aria-labelledby="about-tool"
      className="mt-16 border-t pt-10 text-[15px] leading-relaxed"
    >
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2
            id="about-tool"
            className="font-display text-2xl font-semibold tracking-tight"
          >
            {topic.title}
          </h2>
          <p className="mt-3 max-w-prose text-muted">{topic.what}</p>
          <ol className="mt-6 grid gap-3">
            {topic.steps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span
                  aria-hidden
                  className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent-soft font-mono text-[13px] text-accent"
                >
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <dl className="grid content-start gap-x-10 gap-y-6 sm:grid-cols-2">
          {questions.map(([question, answer]) => (
            <div key={question}>
              <dt className="font-display font-semibold">{question}</dt>
              <dd className="mt-1 text-muted">{answer}</dd>
            </div>
          ))}
        </dl>
      </div>
      {others.length > 0 && (
        <nav aria-label={`More ${section.name} tools`} className="mt-12">
          <h2 className="font-display text-lg font-semibold">
            More {section.name} tools
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {others.map(({ path: to, name }) => (
              <li key={to}>
                <To
                  to={to}
                  className="inline-flex min-h-11 items-center rounded-control border bg-surface px-3.5 text-sm font-medium hover:border-accent"
                >
                  {name}
                </To>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <MadeBy className="mt-10 text-sm text-muted" />
    </section>
  );
}
