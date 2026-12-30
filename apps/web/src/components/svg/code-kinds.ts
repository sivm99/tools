/** Apart from the converter, because the route needs it before the page is opened. */
export const CODE_KINDS = [
  "react",
  "vue",
  "html",
  "css",
  "mask",
  "uri",
] as const;
export type CodeKind = (typeof CODE_KINDS)[number];
