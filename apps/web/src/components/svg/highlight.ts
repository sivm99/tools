export type TokenKind = "tag" | "name" | "text" | "word" | "color";
export type Token = { kind: TokenKind; start: number; end: number };

/** More would slow the page down; a longer file is coloured up to here. */
const MAX_LENGTH = 60_000;

const RULES = new RegExp(
  [
    /(?<tag><\/?[\w:.-]+|\/?>)/,
    /(?<text>"(?:[^"\\]|\\.)*")/,
    /(?<word>\b(?:import|export|const|type|from|as)\b)/,
    /(?<color>#[0-9a-f]{3,8}\b|\bcurrentColor\b|\b\d+(?:\.\d+)?(?:px|%)?)/,
    /(?<name>[\w:-]+(?=\s*[=:])|\.[a-z][\w-]*(?=\s*\{))/,
  ]
    .map((r) => r.source)
    .join("|"),
  "gi",
);

/** Enough to colour JSX, HTML and CSS. Not a parser. */
export function tokenize(code: string): Token[] {
  return [...code.slice(0, MAX_LENGTH).matchAll(RULES)].map((match) => {
    const [kind] = Object.entries(match.groups!).find(
      ([, v]) => v !== undefined,
    )!;
    return {
      kind: kind as TokenKind,
      start: match.index,
      end: match.index + match[0].length,
    };
  });
}
