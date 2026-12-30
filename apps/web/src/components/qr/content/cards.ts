import type { FullContent } from "./schema";

const CRLF = "\r\n";

/** Shared by vCard and iCalendar. */
const escape = (value: string) =>
  value
    .trim()
    .replace(/[\\;,]/g, String.raw`\$&`)
    .replace(/\r?\n/g, String.raw`\n`);

/** At most 75 bytes a line, never cutting a character in half; the rest starts with a space. */
export function fold(line: string) {
  const bytes = new TextEncoder();
  let out = "";
  let used = 0;
  for (const char of line) {
    const size = bytes.encode(char).length;
    if (used + size > 75) {
      out += `${CRLF} `;
      used = 1;
    }
    out += char;
    used += size;
  }
  return out;
}

/** Lines without a value are left out. */
const lines = (rows: (string | [name: string, value: string])[]) =>
  rows
    .filter((row) => typeof row === "string" || row[1].replaceAll(";", ""))
    .map((row) => fold(typeof row === "string" ? row : row.join(":")))
    .join(CRLF);

export function vCard(
  c: FullContent,
  { phone, site }: { phone: string; site: string },
) {
  const [first, last] = [escape(c.first), escape(c.last)];
  return lines([
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${last};${first};;;`,
    ["FN", [first, last].filter(Boolean).join(" ") || escape(c.org)],
    ["ORG", escape(c.org)],
    ["TITLE", escape(c.job)],
    ["TEL;TYPE=CELL", phone],
    ["EMAIL", escape(c.email)],
    ["URL", site],
    ["ADR;TYPE=WORK", `;;${escape(c.address)};;;;`],
    "END:VCARD",
  ]);
}

/** Floating local time: 9:00 stays 9:00 wherever the phone is. */
const stamp = (value: string) => `${value.replace(/[-:]/g, "")}00`;

function nextDay(date: string) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

const isMoment = (value: string, length: number) =>
  value.length >= length && !Number.isNaN(Date.parse(value));

/** Null until it has a name and a start, or while it ends before it starts. */
export function vEvent(c: FullContent) {
  const length = c.allDay ? 10 : 16;
  const start = c.start.slice(0, length);
  const end = c.end.slice(0, length);
  if (!c.title.trim() || !isMoment(start, length)) return null;
  if (end && (!isMoment(end, length) || end < start)) return null;
  const day = (value: string) => value.replaceAll("-", "");
  return lines([
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    ["SUMMARY", escape(c.title)],
    c.allDay ? `DTSTART;VALUE=DATE:${day(start)}` : ["DTSTART", stamp(start)],
    // An all-day event ends on the morning after its last day.
    c.allDay
      ? `DTEND;VALUE=DATE:${day(nextDay(end || start))}`
      : ["DTEND", end && stamp(end)],
    ["LOCATION", escape(c.place)],
    ["DESCRIPTION", escape(c.details)],
    "END:VEVENT",
    "END:VCALENDAR",
  ]);
}
