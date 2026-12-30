import type { Content } from "../content/schema";

/** Undoes `\;` and friends; `\n` is a line break in vCard and iCalendar. */
const unescape = (value: string) =>
  value.replace(/\\(.)/g, (_, c: string) =>
    c === "n" || c === "N" ? "\n" : c,
  );

/** Splits on a separator that isn't escaped. */
export const splitOn = (separator: string, value: string) =>
  value
    .match(new RegExp(`(?:\\\\.|[^\\\\${separator}])*${separator}?`, "gs"))
    ?.map((part) => (part.endsWith(separator) ? part.slice(0, -1) : part))
    .filter(Boolean) ?? [];

/** `WIFI:T:WPA;S:name;;` and `MECARD:N:name;;` */
export function semicolonFields(text: string) {
  const fields: Record<string, string> = {};
  for (const part of splitOn(";", text.slice(text.indexOf(":") + 1))) {
    const at = part.indexOf(":");
    if (at > 0)
      fields[part.slice(0, at).toUpperCase()] = unescape(part.slice(at + 1));
  }
  return fields;
}

/** The first of each property of a vCard or VEVENT, by bare name. */
export function cardFields(text: string) {
  const fields: Record<string, string> = {};
  for (const line of text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/)) {
    const [, name, value] =
      /^(?:[\w-]+\.)?([\w-]+)[^:]*:(.*)$/.exec(line) ?? [];
    if (name && value) fields[name.toUpperCase()] ??= value;
  }
  return fields;
}
const parts = (value = "") =>
  value.split(/(?<!\\);/).map((part) => unescape(part).trim());

export function readVCard(text: string): Partial<Content> {
  const f = cardFields(text);
  const [last = "", first = ""] = parts(f.N);
  return {
    type: "contact",
    first: first || (last ? "" : unescape(f.FN ?? "")),
    last,
    org: parts(f.ORG).filter(Boolean).join(", "),
    job: unescape(f.TITLE ?? ""),
    phone: (f.TEL ?? "").replace(/^tel:/i, ""),
    email: unescape(f.EMAIL ?? ""),
    site: unescape(f.URL ?? ""),
    address: parts(f.ADR).filter(Boolean).join(", "),
  };
}

export function readMeCard(text: string): Partial<Content> {
  const f = semicolonFields(text);
  const [last = "", first = ""] = (f.N ?? "").split(",").map((v) => v.trim());
  return {
    type: "contact",
    first: first || last,
    last: first ? last : "",
    org: f.ORG ?? "",
    phone: f.TEL ?? "",
    email: f.EMAIL ?? "",
    site: f.URL ?? "",
    address: f.ADR ?? "",
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "20261231T093000Z" to what a date input takes, in this phone's time zone. */
function toLocal(value = "") {
  const match = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d*(Z)?)?/.exec(value);
  if (!match) return "";
  const [, y, m, d, hour, minute, utc] = match;
  if (!hour) return `${y}-${m}-${d}`;
  if (!utc) return `${y}-${m}-${d}T${hour}:${minute}`;
  const at = new Date(Date.UTC(+y!, +m! - 1, +d!, +hour, +minute!));
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

const dayBefore = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);

export function readEvent(text: string): Partial<Content> {
  const f = cardFields(text.slice(text.search(/BEGIN:VEVENT/i)));
  const start = toLocal(f.DTSTART);
  const end = toLocal(f.DTEND);
  const allDay = start.length === 10;
  const last = allDay && end.length === 10 ? dayBefore(end) : end;
  return {
    type: "event",
    title: unescape(f.SUMMARY ?? ""),
    start,
    end: allDay && last <= start ? "" : last,
    allDay,
    place: unescape(f.LOCATION ?? ""),
    details: unescape(f.DESCRIPTION ?? ""),
  };
}

const decode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/** `scheme:target?a=b`. Spaces may be written as + by careless makers, so + becomes one, except in the target. */
export function readUri(text: string) {
  const [head = "", ...rest] = text.split("?");
  const values: Record<string, string> = {};
  for (const pair of rest.join("?").split("&")) {
    const [key = "", ...value] = pair.split("=");
    if (key)
      values[key.toLowerCase()] = decode(value.join("=").replaceAll("+", " "));
  }
  return { target: decode(head.slice(head.indexOf(":") + 1)), values };
}
