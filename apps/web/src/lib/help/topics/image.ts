import type { HelpTexts } from "../types";
import { imageFields } from "./image/fields";
import { imageTools } from "./image/tools";

export default {
  tools: imageTools,
  fields: imageFields,
} satisfies HelpTexts;
