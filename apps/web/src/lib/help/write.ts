import type { Sketch, ToolTopic, Topic } from "./types";

export const topic = (
  title: string,
  what: string,
  effect: string,
  example: string,
  sketch?: Sketch,
): Topic => ({ title, what, effect, example, sketch });

export const tool = (
  title: string,
  what: string,
  steps: readonly string[],
  limits: string,
  privacy: string,
): ToolTopic => ({ title, what, steps, limits, privacy });

export const SENT =
  "It is sent to our server to do the work and deleted there as soon as the job ends. We keep no copy, and we don't write down its name or what is in it.";
export const LOCAL =
  "It never leaves your device. All the work is done in this browser.";
