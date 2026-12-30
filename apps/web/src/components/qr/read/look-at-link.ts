/** Second-level endings where the name people know is one part further left. */
const DOUBLE =
  /^(co|com|org|net|gov|ac|edu|nic|res|gen|firm|ind|ne|or|go)\.[a-z]{2}$/;
const SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "is.gd",
  "cutt.ly",
  "rb.gy",
  "ow.ly",
  "shorturl.at",
  "rebrand.ly",
  "t.ly",
  "n3y.in",
]);

export type LinkLook = {
  href: string;
  /** Around the part that says who really owns the site. */
  before: string;
  domain: string;
  after: string;
  warnings: string[];
};

/** Takes a link apart so its real owner stands out. Null for anything that isn't http or https. */
export function lookAtLink(text: string): LinkLook | null {
  const url = URL.parse(text.trim());
  if (!url || !/^https?:$/.test(url.protocol)) return null;
  const host = url.hostname;
  const numeric = /^[\d.]+$|^\[/.test(host);
  const labels = host.split(".");
  const keep = numeric
    ? labels.length
    : DOUBLE.test(labels.slice(-2).join("."))
      ? 3
      : 2;
  const domain = labels.slice(-keep).join(".");
  const warnings = [
    url.username && "The part before the @ is only decoration, not the site.",
    numeric && "It goes to a bare number instead of a named site.",
    /(^|\.)xn--/.test(host) &&
      "The name uses letters that can look like other letters.",
    url.protocol === "http:" &&
      "It isn't encrypted (http). Don't type passwords there.",
    SHORTENERS.has(domain) &&
      "It's a short link, so the real destination is hidden.",
  ].filter((note) => typeof note === "string" && !!note) as string[];
  const user = url.username ? `${url.username}@` : "";
  return {
    href: url.href,
    before: `${url.protocol}//${user}${host.slice(0, host.length - domain.length)}`,
    domain,
    after:
      `${url.port && `:${url.port}`}${url.pathname}${url.search}${url.hash}`.replace(
        /^\/$/,
        "",
      ),
    warnings,
  };
}
