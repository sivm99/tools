import { useLocation } from "@tanstack/react-router";
import { CircleQuestionMark } from "lucide-react";
import { lazy, Suspense, useId, useState } from "react";

import { useFieldContext } from "@/components/forms/form-context";
import { loadTopic } from "@/lib/help";
import { fieldTopic } from "@/lib/help/keys";
import { cn } from "@/lib/utils";

import "./help.css";

const importCard = () => import("./topic-card");
const TopicCard = lazy(importCard);

/** The question mark beside a control. `topic` is its id, such as `/image/compress#quality`. */
export function Help({
  topic,
  label,
  className,
}: {
  topic: string;
  /** What it explains, for screen readers. */
  label?: string;
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const name = label ? `Help: ${label}` : "Help";
  const prepare = () => {
    void importCard().catch(() => null);
    void loadTopic(topic);
  };
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={name}
        title={name}
        onPointerEnter={prepare}
        onFocus={prepare}
        className={cn(
          "relative inline-grid size-5 shrink-0 place-items-center rounded-full text-muted transition-colors after:absolute after:-inset-1 hover:text-accent pointer-coarse:after:-inset-3",
          className,
        )}
      >
        <CircleQuestionMark className="size-[15px]" aria-hidden />
      </button>
      <div
        id={id}
        popover="auto"
        role="dialog"
        aria-label={name}
        onToggle={(e) => setOpen(e.newState === "open")}
        className="help-popover panel bg-surface text-left text-sm font-normal text-fg"
      >
        {open && (
          <Suspense fallback={<p className="text-muted">One moment…</p>}>
            <TopicCard id={topic} />
          </Suspense>
        )}
      </div>
    </>
  );
}

/** A topic id to use instead of the field's own, or `false` for no question mark. */
export type HelpProp = string | false;

/** The question mark of a form field. Finds its topic from the page and the field's name. */
export function FieldHelp({
  label,
  help,
}: {
  label: unknown;
  help?: HelpProp;
}) {
  const topic = useTopic(help);
  if (!topic) return null;
  return (
    <Help
      key={topic}
      topic={topic}
      label={typeof label === "string" ? label : undefined}
    />
  );
}

function useTopic(help: HelpProp | undefined) {
  const { name } = useFieldContext<unknown>();
  const path = useLocation({ select: (l) => l.pathname });
  return help ?? fieldTopic(path, name);
}

/**
 * The heading of a group of choices, with its question mark. The real legend is then hidden, so that
 * the button doesn't become part of the group's name.
 */
export function HelpLegend({
  label,
  help,
}: {
  label: string;
  help?: HelpProp;
}) {
  const topic = useTopic(help);
  if (!topic)
    return <legend className="mb-1.5 text-sm font-medium">{label}</legend>;
  return (
    <>
      <legend className="sr-only">{label}</legend>
      <div className="mb-1.5 flex items-center gap-1.5">
        <span aria-hidden className="text-sm font-medium">
          {label}
        </span>
        <Help key={topic} topic={topic} label={label} />
      </div>
    </>
  );
}
