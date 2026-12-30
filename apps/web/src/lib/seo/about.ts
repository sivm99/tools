import { findTool, sectionOf } from "@/lib/catalog";
import draw from "@/lib/help/topics/draw";
import image from "@/lib/help/topics/image";
import links from "@/lib/help/topics/links";
import pdf from "@/lib/help/topics/pdf";
import qr from "@/lib/help/topics/qr";
import svg from "@/lib/help/topics/svg";
import type { HelpTexts, ToolTopic } from "@/lib/help/types";

import { QUESTIONS, type Questions } from "./questions";

const TEXTS: Record<string, HelpTexts> = { pdf, image, svg, qr, links, draw };

/** Everything a tool's page says about it in words. The build writes the same into the page's HTML. */
export function aboutTool(path: string) {
  const tool = findTool(path);
  const section = sectionOf(path);
  const topic: ToolTopic | undefined =
    section && TEXTS[section.id]?.tools[tool?.path ?? ""];
  if (!tool || !section || !topic) return null;
  const questions: Questions = [
    ...(QUESTIONS[tool.path] ?? []),
    ["What are the limits?", topic.limits],
    ["What happens to my file?", topic.privacy],
    [
      "Is it free?",
      "Yes. There is no account and nothing to pay, and your result gets no added mark.",
    ],
  ];
  return {
    tool,
    section,
    topic,
    questions,
    others: section.tools.filter((other) => other.path !== tool.path),
  };
}
