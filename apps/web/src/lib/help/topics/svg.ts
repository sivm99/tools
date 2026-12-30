import type { HelpTexts } from "../types";
import { codeFields } from "./svg/code";
import { drawingFields } from "./svg/drawing";
import { svgTools } from "./svg/tools";

export default {
  tools: svgTools,
  fields: { ...codeFields, ...drawingFields },
} satisfies HelpTexts;
