/**
 * Which settings of which tool have help. Small on purpose: this is all of the help that every page
 * loads. The texts are in `topics/`, and `help.test.ts` keeps the two in step.
 */
const FIELDS: Record<string, string> = {
  "/pdf/merge": "bookmarks",
  "/pdf/split": "mode ranges every",
  "/pdf/compress": "dpi quality grayscale",
  "/pdf/organize": "pages",
  "/pdf/protect": "password again print copy edit",
  "/pdf/images-to-pdf": "page orientation margin fit",
  "/pdf/pdf-to-images": "format dpi quality pages",
  "/pdf/rotate": "angle pages",
  "/pdf/crop": "top right bottom left pages",
  "/pdf/watermark": "text layout size angle opacity color pages",
  "/pdf/page-numbers": "position format start size margin color pages",
  "/pdf/n-up": "perSheet page gap border",
  "/pdf/extract-text": "pages",
  "/pdf/metadata": "title author subject keywords strip",

  "/image/compress": "by quality targetKb format",
  "/image/resize": "by width height percent lock fit enlarge",
  "/image/crop": "box ratio rw rh circle width",
  "/image/convert": "format quality lossless colors",
  "/image/rotate": "rotate flip flop",
  "/image/adjust": "brightness saturation",
  "/image/palette": "count as copy",
  "/image/favicon": "name fit padding radius background filled",
  "/image/placeholder": "as",
  "/image/base64": "as",

  "/svg/optimize": "precision merge ids scripts viewBox fluid pretty",
  "/svg/to-image":
    "by scales width height format quality padding clear background",
  "/svg/trace": "view mode curve speckle precision layers corner",
  "/svg/to-code": "as name current fluid tidy safe",
  "/svg/recolor": "swaps mono tone hue",
  "/svg/shapes":
    "kind seed complexity contrast layers from to solid paper size points move moving",

  "/qr/create":
    "type url text vpa payee amount note phone message ssid wifiPassword security hidden allDay start end place mapAs store app coin wallet coinAmount modules eye ball fill fg fg2 angle bg ownEyes eyeColor clear logo logoSize logoShape frame caption ecc quiet format px away",

  "/links/shorten": "url slug",
  "/links/utm": "url source medium campaign term content tidy",
  "/links/clean": "url",
};

/** Settings that mean the same in every tool that has them. */
const SHARED = "pages quality width height";

const words = (list = "") => list.split(" ").filter(Boolean);

export const fieldsOf = (path: string) => words(FIELDS[path]);
export const sharedFields = words(SHARED);
export const pathsWithHelp = Object.keys(FIELDS);

/** The help for a setting, or null when there is none. */
export function fieldTopic(path: string, field: string) {
  const clean = path.replace(/\/$/, "");
  return fieldsOf(clean).includes(field) || sharedFields.includes(field)
    ? `${clean}#${field}`
    : null;
}
