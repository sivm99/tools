import { BookOpen } from "lucide-react";
import { use } from "react";

import { Button } from "@/components/ui/button";
import { loadTopic, openHelp } from "@/lib/help";
import type { ToolTopic, Topic } from "@/lib/help/types";

import { SketchView } from "./sketch";

const isTool = (topic: ToolTopic | Topic): topic is ToolTopic =>
  "steps" in topic;

/** What the question mark opens. */
export default function TopicCard({ id }: { id: string }) {
  const topic = use(loadTopic(id));
  if (!topic)
    return (
      <p>The help couldn't be loaded. Check your connection and try again.</p>
    );
  return (
    <>
      <h3 className="font-display text-base font-semibold">{topic.title}</h3>
      <TopicText topic={topic} />
      {isTool(topic) && (
        <Button className="mt-3 w-full text-sm" onClick={() => openHelp(id)}>
          <BookOpen />
          Open the guide
        </Button>
      )}
    </>
  );
}

/** The words of an entry, the same in the popover and in the guide. */
export function TopicText({ topic }: { topic: ToolTopic | Topic }) {
  return isTool(topic) ? (
    <ToolText topic={topic} />
  ) : (
    <SettingText topic={topic} />
  );
}

const SettingText = ({ topic }: { topic: Topic }) => (
  <>
    {topic.sketch && <SketchView name={topic.sketch} />}
    <dl className="mt-2 grid gap-3 leading-relaxed">
      <div>
        <dt className="sr-only">What it is</dt>
        <dd>{topic.what}</dd>
      </div>
      <div>
        <dt className="font-medium">What it does</dt>
        <dd className="text-muted">{topic.effect}</dd>
      </div>
      <div className="rounded-control border bg-bg p-3">
        <dt className="font-medium">Example</dt>
        <dd>{topic.example}</dd>
      </div>
    </dl>
  </>
);

const ToolText = ({ topic }: { topic: ToolTopic }) => (
  <div className="mt-2 grid gap-3 leading-relaxed">
    <p>{topic.what}</p>
    <ol className="grid list-decimal gap-1 pl-5 marker:text-muted">
      {topic.steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
    <div>
      <h4 className="font-medium">Good to know</h4>
      <p className="text-muted">{topic.limits}</p>
    </div>
    <div className="rounded-control border bg-bg p-3">
      <h4 className="font-medium">What happens to your file</h4>
      <p>{topic.privacy}</p>
    </div>
  </div>
);
