/** Small still pictures, drawn by `components/help/sketch.tsx`. */
export type Sketch =
  | "sheet-order"
  | "crop-margins"
  | "split-modes"
  | "qr-recovery"
  | "image-fit"
  | "page-fit"
  | "trace-curves"
  | "page-corners";

export type Topic = {
  title: string;
  /** What it is. */
  what: string;
  /** What changing it does. */
  effect: string;
  /** A worked example with true numbers. */
  example: string;
  sketch?: Sketch;
};

/** The help for a whole tool, behind the question mark beside its title. */
export type ToolTopic = {
  title: string;
  /** What it is for. */
  what: string;
  steps: readonly string[];
  limits: string;
  /** What happens to the file. */
  privacy: string;
};

/**
 * One section's help. Field keys are `<tool path>#<field name>`, such as
 * `/image/compress#quality`; tool keys are the path alone.
 */
export type HelpTexts = {
  tools: Record<string, ToolTopic>;
  fields: Record<string, Topic>;
};

export type HelpEntry = {
  id: string;
  title: string;
  about: string;
  path: string;
};
