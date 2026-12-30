import type { HelpTexts } from "../types";
import { layoutFields } from "./pdf/layout";
import { marksFields } from "./pdf/marks";
import { saveFields } from "./pdf/save";
import { pdfTools } from "./pdf/tools";

export default {
  tools: pdfTools,
  fields: { ...layoutFields, ...marksFields, ...saveFields },
} satisfies HelpTexts;
